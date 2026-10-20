import type { SupabaseClient } from "@supabase/supabase-js";
import { addDays, birthdaysBetween, tripEnd, type Person } from "@/lib/birthdays";
import type { Passenger } from "@/components/admin/contract-form";

const MONTHS = ["janeiro", "fevereiro", "março", "abril", "maio", "junho", "julho", "agosto", "setembro", "outubro", "novembro", "dezembro"];
export const today = () => new Date().toLocaleDateString("en-CA", { timeZone: "America/Sao_Paulo" });
export const br = (iso: string) => (iso ? iso.split("-").reverse().join("/") : "—");
export const dayMonth = (iso: string) => iso.slice(8, 10) + "/" + iso.slice(5, 7);

export type BirthdayQuery = { aba?: string; viagem?: string; filtro?: string; mes?: string; de?: string; ate?: string };

/** Período da aba "Todos os clientes" conforme o filtro escolhido. */
export function rangeFor(q: BirthdayQuery) {
  const t = today();
  const year = Number(t.slice(0, 4));
  const monthRange = (m: number) => {
    const start = `${year}-${String(m).padStart(2, "0")}-01`;
    const end = addDays(m === 12 ? `${year + 1}-01-01` : `${year}-${String(m + 1).padStart(2, "0")}-01`, -1);
    return { start, end, label: `${MONTHS[m - 1]} de ${year}` };
  };
  switch (q.filtro) {
    case "7dias":
      return { start: t, end: addDays(t, 6), label: `próximos 7 dias (${br(t)} a ${br(addDays(t, 6))})` };
    case "mes":
      return monthRange(Number(t.slice(5, 7)));
    case "mesx":
      return monthRange(Math.min(Math.max(Number(q.mes) || 1, 1), 12));
    case "periodo": {
      const start = q.de || t;
      const end = q.ate && q.ate >= start ? q.ate : start;
      return { start, end, label: `${br(start)} a ${br(end)}` };
    }
    default:
      return { start: t, end: t, label: `hoje (${br(t)})` };
  }
}

/** Aniversariantes de todo o cadastro (titulares e dependentes), cada pessoa uma vez. */
export async function allBirthdays(supabase: SupabaseClient, q: BirthdayQuery) {
  const range = rangeFor(q);
  const { data } = await supabase.from("clients").select("id, name, birthdate, phone, dependents");
  const people: Person[] = [];
  let missing = 0;
  for (const c of data ?? []) {
    people.push({ name: c.name, birthdate: c.birthdate ?? "", phone: c.phone ?? "", clientId: c.id });
    if (!c.birthdate) missing++;
    for (const d of (Array.isArray(c.dependents) ? c.dependents : []) as Record<string, string>[]) {
      if (!d.name) continue;
      people.push({ name: d.name, birthdate: d.birthdate ?? "", phone: d.phone || c.phone || "", clientId: c.id, note: `dependente de ${c.name}` });
      if (!d.birthdate) missing++;
    }
  }
  return { ...range, title: `Aniversariantes — ${range.label}`, list: birthdaysBetween(people, range.start, range.end), missing };
}

/** Aniversariantes durante a viagem (passageiros de vendas não canceladas, dias inicial e final incluídos). */
export async function tripBirthdays(supabase: SupabaseClient, packageId: string) {
  const [{ data: pkg }, { data: sales }] = await Promise.all([
    supabase.from("packages").select("id, name, departure, duration").eq("id", packageId).single(),
    supabase.from("contracts").select("travel_date, passengers").eq("package_id", packageId).neq("status", "cancelado"),
  ]);
  if (!pkg) return null;
  const start = (pkg.departure as string) || (sales?.[0]?.travel_date as string) || "";
  if (!start) return { pkg, start: "", end: "", title: String(pkg.name), list: [], missing: 0, noDate: true };
  const end = tripEnd(start, String(pkg.duration ?? ""));
  const passengers = (sales ?? []).flatMap((s) => (Array.isArray(s.passengers) ? s.passengers : []) as Passenger[]);
  const list = birthdaysBetween(
    passengers.map((p) => ({ name: p.name, birthdate: p.birthdate, phone: p.phone ?? "" })),
    start,
    end,
  );
  const missing = new Set(passengers.filter((p) => !p.birthdate).map((p) => p.name)).size;
  return { pkg, start, end, title: `${pkg.name} | ${br(start)} a ${br(end)}`, list, missing, noDate: false };
}
