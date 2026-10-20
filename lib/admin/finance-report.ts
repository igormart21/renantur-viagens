import type { SupabaseClient } from "@supabase/supabase-js";
import { tripEnd } from "@/lib/birthdays";
import { brl, operatorResult, pct, tripResult } from "@/lib/finance";
import { roomInfo, type Room } from "@/lib/rooms";
import { emptyFinance, type Finance } from "./package-finance";
import { packagePrice } from "./sales";
import type { TableData } from "@/lib/pdf/table-pdf";

export type ReportQuery = { relatorio?: string; tipo?: string; ano?: string };
export const REPORTS = [
  ["viagens", "Resultado por viagem"],
  ["realizadas", "Viagens realizadas"],
  ["canceladas", "Canceladas ou não realizadas"],
  ["operadoras", "Ganhos de operadoras"],
  ["mensal", "Fechamento mensal"],
  ["anual", "Fechamento anual"],
] as const;
const MONTHS = ["Jan", "Fev", "Mar", "Abr", "Mai", "Jun", "Jul", "Ago", "Set", "Out", "Nov", "Dez"];
const br = (d: string | null) => (d ? d.split("-").reverse().join("/") : "—");
const STATUS: Record<string, string> = { aberta: "Aberta", realizada: "Realizada", cancelada: "Cancelada" };

/** Carrega pacotes, finanças, vendas e comissões e calcula o resultado de cada saída. */
async function loadTrips(supabase: SupabaseClient) {
  const [{ data: packages }, { data: finances }, { data: sales }, { data: commissions }] = await Promise.all([
    supabase.from("packages").select("id, name, kind, departure, duration, total, entry, installments, monthly"),
    supabase.from("package_finance").select("*"),
    supabase.from("contracts").select("id, package_id, status, total_value, passengers, rooms, signed_at, created_at"),
    supabase.from("sale_commissions").select("*"),
  ]);
  const active = (sales ?? []).filter((s) => s.status !== "cancelado");
  return (packages ?? [])
    .map((p) => {
      const finance: Finance = { ...emptyFinance(), ...((finances ?? []).find((f) => f.package_id === p.id) ?? {}) };
      const mine = active.filter((s) => s.package_id === p.id);
      const passengers = mine.flatMap((s) => (Array.isArray(s.passengers) ? s.passengers : []) as { room?: string; lap?: boolean }[]);
      const rooms = mine.flatMap((s) =>
        ((Array.isArray(s.rooms) ? s.rooms : []) as Room[]).map((r) => ({
          capacity: roomInfo(r.type).capacity,
          guests: passengers.filter((g) => g.room === r.id),
        })),
      ).filter((r) => r.guests.length > 0);
      const result = tripResult({
        sales: mine.map((s) => ({ total_value: Number(s.total_value ?? 0), passengers: (Array.isArray(s.passengers) ? s.passengers : []) as { lap?: boolean }[] })),
        expenses: finance.expenses,
        lodging: finance.lodging,
        pricing: finance.pricing,
        rooms,
        adjustments: finance.adjustments,
      });
      const myCommissions = (commissions ?? []).filter((c) => c.package_id === p.id && mine.some((s) => s.id === c.contract_id));
      const op = operatorResult(finance.operator, myCommissions, finance.receipts, packagePrice(p));
      const end = p.departure ? tripEnd(String(p.departure), String(p.duration ?? "")) : null;
      return {
        pkg: p,
        kind: String(p.kind ?? "renantur"),
        finance,
        result,
        op,
        sales: mine,
        commissions: myCommissions.map((c) => ({ ...c, date: String(mine.find((s) => s.id === c.contract_id)?.signed_at ?? "") })),
        // Renantur: resultado entra na data de encerramento (ou fim da viagem, se não informada).
        refDate: (finance.closed_at as string | null) ?? end,
      };
    })
    .filter((t) => t.sales.length > 0 || t.finance.expenses.length > 0 || t.finance.status !== "aberta");
}

/** Monta o relatório pedido (mesma tabela na tela, no PDF e na planilha). */
export async function buildReport(supabase: SupabaseClient, q: ReportQuery): Promise<TableData & { note: string }> {
  const trips = await loadTrips(supabase);
  const tipo = q.tipo === "renantur" || q.tipo === "operadora" ? q.tipo : "todas";
  const year = Number(q.ano) || new Date().getFullYear();
  const report = REPORTS.find(([k]) => k === q.relatorio)?.[0] ?? "viagens";
  const label = REPORTS.find(([k]) => k === report)![1];
  const filtered = trips.filter((t) => tipo === "todas" || t.kind === tipo);
  const own = filtered.filter((t) => t.kind === "renantur");
  const ops = filtered.filter((t) => t.kind === "operadora");
  const filterLabel = { todas: "Renantur e Operadoras", renantur: "Renantur", operadora: "Operadoras" }[tipo];

  if (report === "operadoras") {
    const rows = ops.map((t) => [t.finance.operator.name || "—", String(t.pkg.name), br(t.pkg.departure as string), brl(t.op.sold), brl(t.op.generated), brl(t.op.received), brl(t.op.toReceive)]);
    const sum = (k: "sold" | "generated" | "received" | "toReceive") => brl(ops.reduce((s, t) => s + t.op[k], 0));
    return {
      title: label,
      subtitle: `Operadoras · comissão das vendas confirmadas`,
      columns: ["Operadora", "Pacote", "Saída", "Vendido", "Comissão gerada", "Recebida", "A receber"],
      rows,
      total: ["Total", "", "", sum("sold"), sum("generated"), sum("received"), sum("toReceive")],
      widths: [1.4, 2.4, 1, 1.2, 1.2, 1.2, 1.2],
      landscape: true,
      note: "Gerada = vendas confirmadas; recebida = pagamentos registrados da operadora. A comissão recebida não é somada de novo como lucro.",
    };
  }

  if (report === "mensal" || report === "anual") {
    const bucket = (date: string | null | undefined) => (date ? (report === "mensal" ? Number(date.slice(0, 4)) === year && Number(date.slice(5, 7)) : Number(date.slice(0, 4))) : false);
    const keys = report === "mensal" ? MONTHS.map((_, i) => i + 1) : [...new Set(trips.flatMap((t) => [t.refDate, ...t.commissions.map((c) => c.date)]).filter(Boolean).map((d) => Number(String(d).slice(0, 4))))].sort();
    const rows = keys.map((k) => {
      const done = own.filter((t) => t.finance.status === "realizada" && bucket(t.refDate) === k);
      const cancelled = own.filter((t) => t.finance.status === "cancelada" && bucket(t.finance.closed_at) === k);
      const generated = ops.flatMap((t) => t.commissions).filter((c) => bucket(c.date) === k).reduce((s, c) => s + Number(c.amount), 0);
      const received = ops.flatMap((t) => t.finance.receipts).filter((r) => bucket(r.date) === k).reduce((s, r) => s + Number(r.amount), 0);
      const ownResult = done.reduce((s, t) => s + t.result.final, 0);
      const cancelResult = cancelled.reduce((s, t) => s + t.result.final, 0);
      return { k, done: done.length, ownResult, cancelResult, generated, received, total: ownResult + cancelResult + generated };
    });
    const total = rows.reduce((a, r) => ({ ...a, done: a.done + r.done, ownResult: a.ownResult + r.ownResult, cancelResult: a.cancelResult + r.cancelResult, generated: a.generated + r.generated, received: a.received + r.received, total: a.total + r.total }), { k: 0, done: 0, ownResult: 0, cancelResult: 0, generated: 0, received: 0, total: 0 });
    const fmt = (r: typeof total, name: string) => [name, r.done, brl(r.ownResult), brl(r.cancelResult), brl(r.generated), brl(r.received), brl(r.total)];
    return {
      title: label,
      subtitle: `${filterLabel} · ${report === "mensal" ? `ano de ${year}` : "todos os anos"}`,
      columns: [report === "mensal" ? "Mês" : "Ano", "Viagens encerradas", "Resultado Renantur", "Canceladas", "Comissão gerada", "Comissão recebida", "Resultado consolidado"],
      rows: rows.map((r) => fmt(r, report === "mensal" ? MONTHS[r.k - 1] : String(r.k))),
      total: fmt(total, report === "mensal" ? `Acumulado ${year}` : "Total"),
      widths: [1, 1, 1.3, 1.2, 1.2, 1.2, 1.4],
      landscape: true,
      note: "Renantur: data de encerramento da saída (canceladas: data do fechamento financeiro). Operadoras: comissão gerada pela data da venda; recebida pela data do pagamento. O consolidado soma o ganho da agência (lucro das viagens + comissão gerada), nunca o valor integral vendido pelas operadoras.",
    };
  }

  const list = own.filter((t) => (report === "realizadas" ? t.finance.status === "realizada" : report === "canceladas" ? t.finance.status === "cancelada" : true));
  const rows = list.map((t) => [
    String(t.pkg.name),
    br(t.pkg.departure as string),
    STATUS[t.finance.status],
    t.result.pax,
    brl(t.result.revenue),
    brl(t.result.realized),
    brl(t.result.adjustments),
    `${t.result.final >= 0 ? "Lucro" : "Prejuízo"} ${brl(Math.abs(t.result.final))}`,
    pct(t.result.margin),
  ]);
  const sum = (k: "revenue" | "realized" | "adjustments" | "final") => list.reduce((s, t) => s + t.result[k], 0);
  const final = sum("final");
  // Operadoras entram no resultado por viagem pelo ganho (comissão), não pelo valor vendido.
  const opRows = report === "viagens" ? ops.map((t) => [`${t.pkg.name} (operadora)`, br(t.pkg.departure as string), STATUS[t.finance.status], t.sales.reduce((s, v) => s + (Array.isArray(v.passengers) ? v.passengers.filter((p: { lap?: boolean }) => !p?.lap).length : 0), 0), brl(t.op.sold), "—", "—", `Comissão ${brl(t.op.generated)}`, "—"]) : [];
  return {
    title: label,
    subtitle: `${filterLabel} · ${report === "canceladas" ? "devoluções e custos não recuperados reduzem o resultado" : "custos realizados (previstos quando ainda pendentes)"}`,
    columns: ["Pacote", "Saída", "Situação", "Passag.", "Receita", "Custos", "Ajustes", "Resultado", "Margem"],
    rows: [...rows, ...opRows],
    total: ["Total Renantur", "", "", list.reduce((s, t) => s + t.result.pax, 0), brl(sum("revenue")), brl(sum("realized")), brl(sum("adjustments")), `${final >= 0 ? "Lucro" : "Prejuízo"} ${brl(Math.abs(final))}`, ""],
    widths: [2.6, 1, 1, 0.7, 1.2, 1.2, 1, 1.5, 0.8],
    landscape: true,
    note: "Viagem cancelada não tem resultado zero: registre devoluções e custos não recuperados em Ajustes, na aba Resultado do pacote.",
  };
}
