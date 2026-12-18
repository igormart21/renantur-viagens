"use server";

import { moneyValue, validatePackage } from "./package-validation";
import { isAdmin } from "./auth";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { createClient, createServiceClient } from "@/lib/supabase/server";
import { getEntity, type EntityConfig } from "./entities";
import { syncSeatsUsed, validateSeats } from "./sales";
import { isRoomType, overCapacity, roomInfo, type Room } from "@/lib/rooms";
import type { Passenger } from "@/components/admin/contract-form";

/** Converte os valores do FormData conforme o tipo de cada campo. */
function buildRow(entity: EntityConfig, formData: FormData) {
  const row: Record<string, unknown> = {};
  for (const field of entity.fields) {
    const raw = formData.get(field.key);
    switch (field.type) {
      case "boolean":
        row[field.key] = formData.get(field.key) === "on" || raw === "true";
        break;
      case "number": {
        const n = raw === null || raw === "" ? null : Number(raw);
        row[field.key] = Number.isNaN(n as number) ? null : n;
        break;
      }
      case "gallery":
      case "array": {
        const text = (raw as string) ?? "";
        row[field.key] = text
          .split("\n")
          .map((s) => s.trim())
          .filter(Boolean);
        break;
      }
      case "structured":
      case "dependents":
      case "json": {
        const text = ((raw as string) ?? "").trim();
        try {
          row[field.key] = text ? JSON.parse(text) : [];
        } catch {
          throw new Error(`Preencha corretamente o campo ${field.label}.`);
        }
        break;
      }
      case "date":
        row[field.key] = raw && raw !== "" ? raw : null;
        break;
      default:
        row[field.key] = (raw as string) ?? "";
    }
  }
  return row;
}

export async function saveEntityRow(entityKey: string, formData: FormData) {
  const entity = getEntity(entityKey);
  if (!entity) throw new Error("Entidade desconhecida");

  try {
    const supabase = await createClient();
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return { error: "Sua sessão expirou. Entre novamente para salvar." };
    const id = formData.get("id");
    const row = buildRow(entity, formData);
    if (entityKey === "pacotes") validatePackage(row);
    const { error } = id
      ? await supabase.from(entity.table).update(row).eq("id", id)
      : await supabase.from(entity.table).insert(row);
    if (error) {
      if (entityKey === "pacotes" && ["PGRST204", "42703"].includes(error.code)) return { error: "O cadastro precisa ser atualizado pela equipe técnica antes de salvar as novas informações do pacote." };
      return { error: entityKey === "pacotes" && error.code === "23505" ? "Essa URL já está em uso. Escolha outra URL para o pacote." : error.message };
    }
  } catch (error) {
    return { error: error instanceof Error ? error.message : "Não foi possível salvar. Tente novamente." };
  }

  revalidatePath(`/admin/${entityKey}`);
  revalidatePath("/", "layout"); // reflete no site público
  redirect(entityKey === "pacotes" ? `/admin/pacotes?tipo=${formData.get("kind") || "renantur"}` : `/admin/${entityKey}`);
}

export async function deleteEntityRow(entityKey: string, id: number) {
  const entity = getEntity(entityKey);
  if (!entity) throw new Error("Entidade desconhecida");

  const supabase = await createClient();
  const { error } = await supabase.from(entity.table).delete().eq("id", id);
  if (error) throw new Error(error.message);

  revalidatePath(`/admin/${entityKey}`);
  revalidatePath("/", "layout");
}

/** Copia o pacote (fotos, roteiro, valores…) como inativo, para só ajustar as datas. */
export async function duplicatePackage(id: number) {
  const supabase = await createClient();
  const { data: pkg, error } = await supabase.from("packages").select("*").eq("id", id).single();
  if (error || !pkg) throw new Error("Pacote não encontrado.");
  const rest = { ...pkg };
  for (const key of ["id", "created_at", "updated_at"]) delete rest[key];
  const { data: copy, error: insertError } = await supabase
    .from("packages")
    .insert({
      ...rest,
      name: `${pkg.name} (cópia)`,
      slug: `${pkg.slug || "pacote"}-copia-${Date.now().toString(36)}`,
      active: false,
      seats_used: 0,
      departure: null,
      return_date: null,
    })
    .select("id")
    .single();
  if (insertError || !copy) throw new Error(insertError?.message ?? "Não foi possível duplicar.");
  revalidatePath("/admin/pacotes");
  redirect(`/admin/pacotes/${copy.id}/edit`);
}

const SETTINGS_FIELDS = [
  "brand_name",
  "brand_tagline",
  "whatsapp",
  "phone",
  "email",
  "location",
  "instagram",
  "facebook",
  "google_reviews_url",
  "about_title",
  "about_text",
  "cnpj",
  "address",
  "website",
  "logo_url",
  "contract_terms",
];

export async function saveSettings(formData: FormData) {
  const supabase = await createClient();
  const row: Record<string, unknown> = { id: 1 };
  for (const key of SETTINGS_FIELDS) {
    row[key] = String(formData.get(key) ?? "");
  }
  const { error } = await supabase
    .from("site_settings")
    .upsert(row, { onConflict: "id" });
  if (error) throw new Error(error.message);

  revalidatePath("/admin/configuracoes");
  revalidatePath("/", "layout");
  redirect("/admin/configuracoes");
}

export async function saveContract(formData: FormData) {
  try {
    const supabase = await createClient();
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return { error: "Sua sessão expirou. Entre novamente para salvar." };
    const id = formData.get("id") ? String(formData.get("id")) : null;
    const num = (key: string) => {
      const raw = formData.get(key);
      return raw && raw !== "" ? Number(raw) : null;
    };
    const clientId = num("client_id");
    const packageId = num("package_id");
    if (!clientId) return { error: "Selecione o responsável financeiro." };
    if (!packageId) return { error: "Selecione o pacote." };
    const status = String(formData.get("status") || "rascunho");
    const passengers: Passenger[] = (JSON.parse(String(formData.get("passengers") || "[]")) as Passenger[]).map((p) => ({
      name: String(p.name ?? "").trim(),
      doc: String(p.doc ?? ""),
      birthdate: String(p.birthdate ?? ""),
      seat: p.lap || !p.seat ? null : Number(p.seat),
      lap: Boolean(p.lap),
      boarding: String(p.boarding ?? ""),
      price: Number(p.price) || 0,
      rg: String(p.rg ?? ""),
      rg_issuer: String(p.rg_issuer ?? ""),
      phone: String(p.phone ?? ""),
      contact: String(p.contact ?? ""),
      room: p.room ? String(p.room) : undefined,
    }));
    const rooms: Room[] = (JSON.parse(String(formData.get("rooms") || "[]")) as Room[])
      .filter((r) => r?.id && isRoomType(r.type))
      .map((r) => ({ id: String(r.id), type: r.type, apto: String(r.apto ?? ""), notes: String(r.notes ?? "") }));

    let othersQuery = supabase.from("contracts").select("passengers, rooms").eq("package_id", packageId).neq("status", "cancelado");
    if (id) othersQuery = othersQuery.neq("id", id);
    const [{ data: pkg }, { data: client }, { data: others }, { data: previous }] = await Promise.all([
      supabase.from("packages").select("name, seats").eq("id", packageId).single(),
      supabase.from("clients").select("name").eq("id", clientId).single(),
      othersQuery,
      id ? supabase.from("contracts").select("package_id").eq("id", id).single() : Promise.resolve({ data: null }),
    ]);
    if (!pkg || !client) return { error: "Pacote ou cliente não encontrado." };

    // ponytail: validação sem lock — duas vendas simultâneas podem disputar o mesmo assento; trocar por constraint/RPC se o volume crescer.
    const seatError = validateSeats(
      passengers,
      Number(pkg.seats ?? 64),
      (others ?? []).map((o) => (Array.isArray(o.passengers) ? o.passengers : [])),
      status !== "cancelado",
    );
    if (seatError) return { error: seatError };
    if (status !== "cancelado") {
      const otherRooms = (others ?? []).flatMap((o) => (Array.isArray(o.rooms) ? (o.rooms as Room[]) : []));
      const otherGuests = (others ?? []).flatMap((o) => (Array.isArray(o.passengers) ? (o.passengers as Passenger[]) : []));
      const known = new Set([...rooms, ...otherRooms].map((r) => r.id));
      for (const p of passengers) if (p.room && !known.has(p.room)) p.room = undefined;
      const full = overCapacity([...rooms, ...otherRooms], [...passengers, ...otherGuests]);
      if (full) return { error: `O quarto ${full.type} está acima da capacidade (${roomInfo(full.type).capacity} pessoas). Ajuste a acomodação.` };
    }

    const row = {
      client_id: clientId,
      package_id: packageId,
      title: `${pkg.name} — ${client.name}`,
      passengers,
      rooms,
      total_value: passengers.reduce((sum, p) => sum + p.price, 0),
      entry_value: num("entry_value") ?? 0,
      installments: num("installments") ?? 1,
      status,
      travel_date: formData.get("travel_date") || null,
      signed_at: formData.get("signed_at") || null,
      how_heard: String(formData.get("how_heard") ?? ""),
      payment_method: String(formData.get("payment_method") ?? ""),
      notes: String(formData.get("notes") ?? ""),
    };
    const { error } = id
      ? await supabase.from("contracts").update(row).eq("id", id)
      : await supabase.from("contracts").insert(row);
    if (error) return { error: error.message };
    await syncSeatsUsed(supabase, [packageId, previous?.package_id]);
  } catch (error) {
    return { error: error instanceof Error ? error.message : "Não foi possível salvar. Tente novamente." };
  }

  revalidatePath("/admin/contratos");
  revalidatePath("/", "layout"); // vagas no site
  redirect("/admin/contratos");
}

export async function deleteContract(id: number) {
  const supabase = await createClient();
  const { data } = await supabase.from("contracts").select("package_id").eq("id", id).single();
  const { error } = await supabase.from("contracts").delete().eq("id", id);
  if (error) throw new Error(error.message);
  await syncSeatsUsed(supabase, [data?.package_id]);
  revalidatePath("/admin/contratos");
  revalidatePath("/", "layout");
}

// ───── Rooming list (encaixe entre vendas da mesma saída) ─────
type SaleRooms = { id: number; package_id: number; passengers: Passenger[]; rooms: Room[] };

/** Carrega todas as vendas ativas da saída da venda informada. */
async function loadTripSales(saleId: number) {
  const supabase = await createClient();
  const { data: sale } = await supabase.from("contracts").select("package_id").eq("id", saleId).single();
  if (!sale) throw new Error("Venda não encontrada. Atualize a página.");
  const { data } = await supabase
    .from("contracts")
    .select("id, package_id, passengers, rooms")
    .eq("package_id", sale.package_id)
    .neq("status", "cancelado");
  const sales = (data ?? []).map((s) => ({
    ...s,
    passengers: Array.isArray(s.passengers) ? s.passengers : [],
    rooms: Array.isArray(s.rooms) ? s.rooms : [],
  })) as SaleRooms[];
  return { supabase, packageId: sale.package_id, sales };
}

async function saveTripSales(
  { supabase, packageId, sales }: Awaited<ReturnType<typeof loadTripSales>>,
  changed: Set<number>,
) {
  const full = overCapacity(sales.flatMap((s) => s.rooms), sales.flatMap((s) => s.passengers));
  if (full) throw new Error(`O quarto ${full.type} ficaria acima da capacidade (${roomInfo(full.type).capacity} pessoas).`);
  // ponytail: grava venda a venda sem transação; duas pessoas editando o mesmo rooming ao mesmo tempo podem sobrescrever uma à outra.
  for (const s of sales.filter((s) => changed.has(s.id))) {
    const { error } = await supabase.from("contracts").update({ passengers: s.passengers, rooms: s.rooms }).eq("id", s.id);
    if (error) throw new Error(error.message);
  }
  revalidatePath(`/admin/viagens/${packageId}`);
}

/** Move um passageiro para um quarto da saída, para um quarto novo ("new:<tipo>") ou para os pendentes (""). */
export async function movePassenger(saleId: number, index: number, target: string) {
  const trip = await loadTripSales(saleId);
  const sale = trip.sales.find((s) => s.id === saleId);
  if (!sale?.passengers[index]) throw new Error("Passageiro não encontrado. Atualize a página.");
  let room: string | undefined = target || undefined;
  if (target.startsWith("new:")) {
    const type = target.slice(4);
    if (!isRoomType(type)) throw new Error("Tipo de quarto inválido.");
    room = crypto.randomUUID();
    sale.rooms.push({ id: room, type });
  } else if (room && !trip.sales.some((s) => s.rooms.some((r) => r.id === room))) {
    throw new Error("Quarto não encontrado nesta saída. Atualize a página.");
  }
  sale.passengers[index] = { ...sale.passengers[index], room };
  await saveTripSales(trip, new Set([saleId]));
}

/** Altera configuração, nº do apartamento ou observações. Bloqueia reduzir abaixo dos ocupantes. */
export async function updateRoom(saleId: number, roomId: string, patch: Partial<Pick<Room, "type" | "apto" | "notes">>) {
  if (patch.type !== undefined && !isRoomType(patch.type)) throw new Error("Tipo de quarto inválido.");
  const trip = await loadTripSales(saleId);
  const sale = trip.sales.find((s) => s.id === saleId);
  if (!sale) throw new Error("Venda não encontrada.");
  sale.rooms = sale.rooms.map((r) => (r.id === roomId ? { ...r, ...patch } : r));
  try {
    await saveTripSales(trip, new Set([saleId]));
  } catch (e) {
    if (patch.type) throw new Error("Há mais ocupantes do que essa configuração comporta. Retire ou transfira alguém antes.");
    throw e;
  }
}

/** Exclui o quarto; quem estava nele (de qualquer venda) volta aos pendentes. */
export async function deleteRoom(saleId: number, roomId: string) {
  const trip = await loadTripSales(saleId);
  const changed = new Set<number>();
  for (const s of trip.sales) {
    if (s.rooms.some((r) => r.id === roomId)) {
      s.rooms = s.rooms.filter((r) => r.id !== roomId);
      changed.add(s.id);
    }
    s.passengers = s.passengers.map((p) => {
      if (p.room !== roomId) return p;
      changed.add(s.id);
      return { ...p, room: undefined };
    });
  }
  await saveTripSales(trip, changed);
}

// ───── Prestadores e fornecedores ─────
const PROVIDER_FIELDS = ["category", "name", "city", "phone", "state", "country", "services", "notes", "contact", "email", "address", "website", "doc"];

export async function saveProvider(formData: FormData) {
  try {
    const supabase = await createClient();
    const row: Record<string, string> = {};
    for (const key of PROVIDER_FIELDS) row[key] = String(formData.get(key) ?? "").trim();
    for (const [key, label] of [["category", "a categoria"], ["name", "o nome"], ["city", "a cidade"], ["phone", "o telefone/WhatsApp"]])
      if (!row[key]) return { error: `Informe ${label}.` };
    const id = formData.get("id");
    const { error } = id
      ? await supabase.from("providers").update(row).eq("id", id)
      : await supabase.from("providers").insert(row);
    if (error) return { error: error.message };
  } catch (error) {
    return { error: error instanceof Error ? error.message : "Não foi possível salvar." };
  }
  revalidatePath("/admin/prestadores");
  redirect("/admin/prestadores?salvo=1");
}

/** Inativa/reativa sem apagar cadastro nem histórico. */
export async function setProviderActive(id: number, active: boolean) {
  const supabase = await createClient();
  const { error } = await supabase.from("providers").update({ active }).eq("id", id);
  if (error) throw new Error(error.message);
  revalidatePath("/admin/prestadores");
}

export async function addTripProvider(packageId: number, providerId: number, service: string) {
  const supabase = await createClient();
  const { error } = await supabase.from("trip_providers").insert({ package_id: packageId, provider_id: providerId, service });
  if (error) throw new Error(error.message);
  revalidatePath(`/admin/viagens/${packageId}`);
}

export async function removeTripProvider(id: number, packageId: number) {
  const supabase = await createClient();
  const { error } = await supabase.from("trip_providers").delete().eq("id", id);
  if (error) throw new Error(error.message);
  revalidatePath(`/admin/viagens/${packageId}`);
}

// ───── Financeiro dos pacotes (somente administradores; RLS no banco) ─────
const FINANCE_KEYS = ["expenses", "lodging", "pricing", "operator", "receipts", "status", "closed_at", "adjustments"] as const;
type FinancePatch = Partial<Record<(typeof FINANCE_KEYS)[number], unknown>>;

export async function savePackageFinance(packageId: number, patch: FinancePatch) {
  try {
    if (!(await isAdmin())) return { error: "Somente administradores podem alterar o financeiro." };
    const supabase = await createClient();
    const row: Record<string, unknown> = { package_id: packageId };
    for (const key of FINANCE_KEYS) if (key in patch) row[key] = patch[key];
    if (row.status && !["aberta", "realizada", "cancelada"].includes(String(row.status))) return { error: "Situação inválida." };
    if ("closed_at" in row && !row.closed_at) row.closed_at = null;
    const { error } = await supabase.from("package_finance").upsert(row, { onConflict: "package_id" });
    if (error) return { error: error.message };
    // Vendas feitas antes de cadastrar a comissão passam a ter o registro (as já registradas não mudam).
    if ("operator" in patch) {
      const op = patch.operator as { pct?: number; base_per_person?: number | null };
      const [{ data: sales }, { data: done }] = await Promise.all([
        supabase.from("contracts").select("id, total_value, passengers").eq("package_id", packageId).neq("status", "cancelado"),
        supabase.from("sale_commissions").select("contract_id").eq("package_id", packageId),
      ]);
      const has = new Set((done ?? []).map((d) => d.contract_id));
      const missing = (sales ?? [])
        .filter((v) => !has.has(v.id))
        .map((v) => {
          const pax = (Array.isArray(v.passengers) ? v.passengers : []).filter((p: { lap?: boolean }) => !p?.lap).length;
          const perPerson = op.base_per_person ? Number(op.base_per_person) : null;
          const base = perPerson != null ? perPerson * pax : Number(v.total_value ?? 0);
          const pct = Number(op.pct ?? 0);
          return { contract_id: v.id, package_id: packageId, pct, base_per_person: perPerson, base, amount: Math.round(base * pct) / 100 };
        });
      if (missing.length) await supabase.from("sale_commissions").insert(missing);
    }
  } catch (error) {
    return { error: error instanceof Error ? error.message : "Não foi possível salvar." };
  }
  revalidatePath(`/admin/pacotes/${packageId}/financeiro`);
  revalidatePath("/admin/relatorios/financeiro");
  return { ok: true };
}

/** "Aplicar preço ao pacote": atualiza o valor à vista e recalcula a parcela mantendo entrada e nº de parcelas. */
export async function applyPackagePrice(packageId: number, price: number) {
  try {
    if (!(await isAdmin())) return { error: "Somente administradores podem aplicar o preço." };
    if (!(price > 0)) return { error: "Informe um preço válido." };
    const supabase = await createClient();
    const { data: pkg } = await supabase.from("packages").select("entry, installments").eq("id", packageId).single();
    const fmt = (v: number) => v.toLocaleString("pt-BR", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
    const entry = moneyValue(pkg?.entry) ?? 0;
    const installments = Number(pkg?.installments ?? 0);
    const row: Record<string, unknown> = { total: fmt(price) };
    if (installments > 0) row.monthly = fmt(Math.max(price - entry, 0) / installments);
    const { error } = await supabase.from("packages").update(row).eq("id", packageId);
    if (error) return { error: error.message };
  } catch (error) {
    return { error: error instanceof Error ? error.message : "Não foi possível aplicar o preço." };
  }
  revalidatePath(`/admin/pacotes/${packageId}/financeiro`);
  revalidatePath("/", "layout");
  return { ok: true };
}

/** Concede/retira acesso ao financeiro. Sempre mantém ao menos um administrador. */
export async function setAdmin(email: string, on: boolean) {
  if (!(await isAdmin())) throw new Error("Somente administradores podem alterar permissões.");
  const supabase = await createClient();
  if (on) {
    const { error } = await supabase.from("admin_users").upsert({ email: email.toLowerCase() });
    if (error) throw new Error(error.message);
  } else {
    const { count } = await supabase.from("admin_users").select("*", { count: "exact", head: true });
    if ((count ?? 0) <= 1) throw new Error("É preciso manter ao menos um administrador.");
    const { error } = await supabase.from("admin_users").delete().ilike("email", email);
    if (error) throw new Error(error.message);
  }
  revalidatePath("/admin/equipe");
}

export async function deleteQuote(id: number) {
  const supabase = await createClient();
  const { error } = await supabase.from("quotes").delete().eq("id", id);
  if (error) throw new Error(error.message);
  revalidatePath("/admin/cotacoes");
}

export async function setQuoteStatus(id: number, status: string) {
  const supabase = await createClient();
  const { error } = await supabase.from("quotes").update({ status }).eq("id", id);
  if (error) throw new Error(error.message);
  revalidatePath("/admin/cotacoes");
}

// ───── Conta / Perfil ─────
export async function updateProfile(
  _prev: { error?: string; ok?: boolean } | null,
  formData: FormData,
) {
  const email = String(formData.get("email") ?? "").trim();
  const password = String(formData.get("password") ?? "");
  const supabase = await createClient();

  const payload: { email?: string; password?: string } = {};
  if (email) payload.email = email;
  if (password) payload.password = password;
  if (!payload.email && !payload.password) {
    return { error: "Informe um novo e-mail ou senha." };
  }
  if (payload.password && payload.password.length < 6) {
    return { error: "A senha deve ter ao menos 6 caracteres." };
  }

  const { error } = await supabase.auth.updateUser(payload);
  if (error) return { error: error.message };

  revalidatePath("/admin/perfil");
  return { ok: true };
}

// ───── Equipe (requer service role key) ─────
function hasServiceKey() {
  return Boolean(process.env.SUPABASE_SERVICE_ROLE_KEY);
}

export async function addAgent(
  _prev: { error?: string; ok?: boolean } | null,
  formData: FormData,
) {
  if (!hasServiceKey()) return { error: "service-role-missing" };
  const name = String(formData.get("name") ?? "").trim();
  const email = String(formData.get("email") ?? "").trim();
  const password = String(formData.get("password") ?? "");
  if (!email || password.length < 6) {
    return { error: "Informe e-mail e senha (mín. 6 caracteres)." };
  }

  const supabase = await createServiceClient();
  const { error } = await supabase.auth.admin.createUser({
    email,
    password,
    email_confirm: true,
    user_metadata: { name },
  });
  if (error) return { error: error.message };

  revalidatePath("/admin/equipe");
  return { ok: true };
}

export async function deleteAgent(userId: string) {
  if (!hasServiceKey()) throw new Error("service-role-missing");
  const supabase = await createServiceClient();
  const { error } = await supabase.auth.admin.deleteUser(userId);
  if (error) throw new Error(error.message);
  revalidatePath("/admin/equipe");
}

/** Mensagens de erro do Supabase Auth em português (o Supabase só responde em inglês). */
function loginErrorPt(code?: string) {
  switch (code) {
    case "invalid_credentials":
      return "E-mail ou senha incorretos. Confira os dados e tente novamente.";
    case "email_not_confirmed":
      return "Este e-mail ainda não foi confirmado.";
    case "user_banned":
      return "Este usuário está bloqueado. Fale com o administrador.";
    case "over_request_rate_limit":
    case "over_email_send_rate_limit":
      return "Muitas tentativas seguidas. Aguarde alguns minutos e tente de novo.";
    default:
      return "Não foi possível entrar agora. Tente novamente em instantes.";
  }
}

export async function signIn(formData: FormData) {
  const email = String(formData.get("email") ?? "");
  const password = String(formData.get("password") ?? "");
  const redirectTo = String(formData.get("redirect") ?? "/admin");

  const supabase = await createClient();
  const { error } = await supabase.auth.signInWithPassword({ email, password });
  if (error) {
    return { error: loginErrorPt(error.code) };
  }
  redirect(redirectTo || "/admin");
}

export async function signOut() {
  const supabase = await createClient();
  await supabase.auth.signOut();
  redirect("/admin/login");
}
