/**
 * Cálculos financeiros dos pacotes (preço sugerido, hospedagem, resultado da saída).
 * Funções puras — usadas no painel, nos relatórios e nos testes.
 */

export type Charge = "pessoa" | "grupo" | "veiculo" | "diaria" | "apartamento";
export const CHARGES: { value: Charge; label: string }[] = [
  { value: "pessoa", label: "Por pessoa" },
  { value: "grupo", label: "Por grupo / serviço" },
  { value: "veiculo", label: "Por veículo" },
  { value: "diaria", label: "Por diária" },
  { value: "apartamento", label: "Por apartamento" },
];
export const EXPENSE_CATEGORIES = [
  "Aéreo",
  "Transfer",
  "Ônibus / fretamento",
  "Hospedagem extra",
  "Guia acompanhante",
  "Guia local",
  "Bugueiro",
  "City tour",
  "Passeios",
  "Ingressos",
  "Alimentação da equipe",
  "Serviço de bordo",
  "Seguro",
  "Publicidade",
  "Outras despesas",
];

export type Expense = {
  id: string;
  category: string;
  description: string;
  provider_id?: number | null;
  charge: Charge;
  /** Quantidade (ignorada em "por pessoa", que usa o total de viajantes). */
  qty: number;
  /** Valor unitário (por pessoa, por serviço, por veículo, por diária…). */
  unit: number;
  /** Valor total realizado (preenchido quando a despesa é confirmada). */
  actual?: number | null;
  notes?: string;
};

export type Basis = "apto_diaria" | "apto_periodo" | "pessoa_diaria" | "pessoa_periodo";
export const BASES: { value: Basis; label: string }[] = [
  { value: "apto_diaria", label: "Por apartamento, por diária" },
  { value: "apto_periodo", label: "Por apartamento, período completo" },
  { value: "pessoa_diaria", label: "Por pessoa, por diária" },
  { value: "pessoa_periodo", label: "Por pessoa, período completo" },
];
export type Quote = { rate: number; basis: Basis };
export type Lodging = { hotel?: string; nights?: number; single?: Quote; duplo?: Quote; actual?: number | null };
export type Pricing = { payers?: number; staff?: number; courtesies?: number; margin?: number };
export type Operator = { name?: string; reference?: string; block?: number; pct?: number; base_per_person?: number | null };
export type Receipt = { date: string; amount: number; note?: string };
export type Adjustment = { description: string; amount: number };

const n = (v: unknown) => (Number.isFinite(Number(v)) ? Number(v) : 0);

/** Custo do apartamento e por pessoa. Valor já "por pessoa, período" não é multiplicado nem dividido. */
export function roomCost(q: Quote | undefined, nights: number, occupants: number) {
  if (!q || !n(q.rate)) return { apartment: 0, perPerson: 0 };
  const rate = n(q.rate);
  const people = Math.max(occupants, 1);
  switch (q.basis) {
    case "apto_diaria":
      return { apartment: rate * nights, perPerson: (rate * nights) / people };
    case "apto_periodo":
      return { apartment: rate, perPerson: rate / people };
    case "pessoa_diaria":
      return { apartment: rate * nights * people, perPerson: rate * nights };
    default:
      return { apartment: rate * people, perPerson: rate };
  }
}

/** Total previsto de uma despesa para um número de viajantes. */
export const plannedExpense = (e: Expense, travelers: number) =>
  e.charge === "pessoa" ? n(e.unit) * travelers : n(e.qty) * n(e.unit);

/** Preço sugerido = custo ÷ (1 − margem). Margem em % sobre a venda (ex.: 40). */
export function suggestedPrice(cost: number, marginPct: number) {
  const m = n(marginPct) / 100;
  if (m < 0 || m >= 1) throw new Error("A margem deve ser menor que 100%.");
  return cost / (1 - m);
}

/**
 * Formação do preço: custos compartilhados ÷ pagantes + custos individuais + hospedagem por pessoa.
 * Custos individuais da equipe e cortesias entram no rateio dos pagantes.
 */
export function priceSheet(expenses: Expense[], lodging: Lodging, pricing: Pricing) {
  const payers = Math.max(n(pricing.payers), 0);
  const travelers = payers + n(pricing.staff) + n(pricing.courtesies);
  const shared = expenses.filter((e) => e.charge !== "pessoa").reduce((s, e) => s + plannedExpense(e, travelers), 0);
  const individual = expenses.filter((e) => e.charge === "pessoa").reduce((s, e) => s + n(e.unit), 0);
  const nonPayers = travelers - payers;
  const basePerPayer = payers ? (shared + individual * nonPayers) / payers + individual : 0;
  const nights = n(lodging.nights);
  const options: { key: "duplo" | "single"; label: string; apartment: number; hotelPerPerson: number; cost: number }[] = (
    [
      ["duplo", "Duplo (por pessoa)", 2],
      ["single", "Single", 1],
    ] as const
  )
    .filter(([key]) => lodging[key] && n(lodging[key]?.rate))
    .map(([key, label, occ]) => {
      const room = roomCost(lodging[key], nights, occ);
      const cost = basePerPayer + room.perPerson;
      return { key, label, apartment: room.apartment, hotelPerPerson: room.perPerson, cost };
    });
  if (options.length === 0) options.push({ key: "duplo", label: "Por pessoa", apartment: 0, hotelPerPerson: 0, cost: basePerPayer });
  return { payers, travelers, shared, individual, basePerPayer, options };
}

type SaleLike = { total_value: number; passengers: { lap?: boolean }[] };
type RoomLike = { capacity: number; guests: { lap?: boolean }[] };

/** Resultado da saída: vendas efetivas menos custos (previstos e realizados) e ajustes. */
export function tripResult(input: {
  sales: SaleLike[];
  expenses: Expense[];
  lodging: Lodging;
  pricing: Pricing;
  rooms: RoomLike[];
  adjustments?: Adjustment[];
}) {
  const pax = input.sales.reduce((s, v) => s + v.passengers.filter((p) => !p.lap).length, 0);
  const revenue = input.sales.reduce((s, v) => s + n(v.total_value), 0);
  const travelers = pax + n(input.pricing.staff) + n(input.pricing.courtesies);
  const nights = n(input.lodging.nights);
  // ponytail: hotel estimado pelo rooming (single = 1 cama; demais usam a cotação duplo por apartamento/pessoa); cotação por acomodação se precisar de triplo.
  const duplo = (occ: number) => roomCost(input.lodging.duplo ?? input.lodging.single, nights, occ);
  const hotelPlanned = input.rooms.length
    ? input.rooms.reduce((s, r) => {
        if (r.capacity === 1) return s + roomCost(input.lodging.single ?? input.lodging.duplo, nights, 1).apartment;
        if (r.capacity === 2) return s + duplo(2).apartment;
        return s + duplo(2).perPerson * r.capacity;
      }, 0)
    : duplo(2).perPerson * pax;
  const expensesPlanned = input.expenses.reduce((s, e) => s + plannedExpense(e, travelers), 0);
  const expensesRealized = input.expenses.reduce((s, e) => s + (e.actual != null && e.actual !== ("" as unknown) ? n(e.actual) : plannedExpense(e, travelers)), 0);
  const pending = input.expenses.filter((e) => e.actual == null || (e.actual as unknown) === "").length;
  const hotelRealized = input.lodging.actual != null && (input.lodging.actual as unknown) !== "" ? n(input.lodging.actual) : hotelPlanned;
  const adjustments = (input.adjustments ?? []).reduce((s, a) => s + n(a.amount), 0);
  const planned = expensesPlanned + hotelPlanned;
  const realized = expensesRealized + hotelRealized;
  const estimated = revenue - planned - adjustments;
  const final = revenue - realized - adjustments;
  const halfEmpty = input.rooms.filter((r) => r.capacity >= 2 && r.guests.filter((g) => !g.lap).length === 1).length;
  return {
    pax,
    revenue,
    planned,
    realized,
    pending,
    adjustments,
    estimated,
    final,
    margin: revenue ? final / revenue : 0,
    halfEmpty,
  };
}

/** Comissão de operadora: gerada (vendas), recebida e a receber; potencial do bloqueio completo. */
export function operatorResult(op: Operator, commissions: { amount: number; base: number }[], receipts: Receipt[], price: number) {
  const generated = commissions.reduce((s, c) => s + n(c.amount), 0);
  const sold = commissions.reduce((s, c) => s + n(c.base), 0);
  const received = receipts.reduce((s, r) => s + n(r.amount), 0);
  const perPerson = op.base_per_person != null && (op.base_per_person as unknown) !== "" ? n(op.base_per_person) : price;
  return {
    sold,
    generated,
    received,
    toReceive: generated - received,
    potential: (n(op.block) * perPerson * n(op.pct)) / 100,
  };
}

export const brl = (v: number) => n(v).toLocaleString("pt-BR", { style: "currency", currency: "BRL" });
export const pct = (v: number) => `${(n(v) * 100).toLocaleString("pt-BR", { maximumFractionDigits: 2 })}%`;
