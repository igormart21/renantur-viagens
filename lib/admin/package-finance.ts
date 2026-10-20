import type { SupabaseClient } from "@supabase/supabase-js";
import { loadTrip } from "./trip";
import { packagePrice } from "./sales";
import type { Adjustment, Expense, Lodging, Operator, Pricing, Receipt } from "@/lib/finance";

export type Finance = {
  expenses: Expense[];
  lodging: Lodging;
  pricing: Pricing;
  operator: Operator;
  receipts: Receipt[];
  status: "aberta" | "realizada" | "cancelada";
  closed_at: string | null;
  adjustments: Adjustment[];
};

export const emptyFinance = (): Finance => ({
  expenses: [],
  lodging: {},
  pricing: { margin: 40 },
  operator: {},
  receipts: [],
  status: "aberta",
  closed_at: null,
  adjustments: [],
});

/** Tudo que a tela financeira de um pacote precisa (somente administradores leem package_finance). */
export async function loadPackageFinance(supabase: SupabaseClient, id: string) {
  const [{ data: pkg }, { data: fin }, { data: sales }, { data: commissions }, { data: providers }, trip] = await Promise.all([
    supabase.from("packages").select("*").eq("id", id).single(),
    supabase.from("package_finance").select("*").eq("package_id", id).maybeSingle(),
    supabase
      .from("contracts")
      .select("id, status, total_value, passengers, signed_at, created_at, clients(name)")
      .eq("package_id", id)
      .order("id"),
    supabase.from("sale_commissions").select("*").eq("package_id", id),
    supabase.from("providers").select("id, name, category, city").eq("active", true).order("name"),
    loadTrip(supabase, id),
  ]);
  if (!pkg) return null;
  const finance: Finance = { ...emptyFinance(), ...(fin ?? {}) };
  const active = (sales ?? []).filter((s) => s.status !== "cancelado");
  return {
    pkg,
    finance,
    price: packagePrice(pkg),
    sales: active.map((s) => ({
      id: s.id as number,
      client: (s.clients as unknown as { name?: string } | null)?.name ?? "—",
      date: String(s.signed_at ?? String(s.created_at).slice(0, 10)),
      total_value: Number(s.total_value ?? 0),
      passengers: (Array.isArray(s.passengers) ? s.passengers : []) as { lap?: boolean }[],
      commission: (commissions ?? []).find((c) => c.contract_id === s.id) ?? null,
    })),
    cancelled: (sales ?? []).filter((s) => s.status === "cancelado").length,
    rooms: trip?.rooms ?? [],
    providers: (providers ?? []) as { id: number; name: string; category: string; city: string }[],
  };
}
