import Link from "next/link";
import { notFound } from "next/navigation";
import { ChevronLeft, TriangleAlert } from "lucide-react";
import { createClient } from "@/lib/supabase/server";
import { requireAdmin } from "@/lib/admin/auth";
import { loadPackageFinance } from "@/lib/admin/package-finance";
import { brl, operatorResult, pct, tripResult } from "@/lib/finance";
import { Card, CardContent } from "@/components/ui/card";
import { FadeIn } from "@/components/admin/fade-in";
import { PackageTabs } from "@/components/admin/package-tabs";
import { ClosingEditor, CostsEditor, OperatorEditor, PricingEditor, ReceiptsEditor } from "@/components/admin/package-finance";

const STATUS: Record<string, string> = { aberta: "Aberta", realizada: "Realizada", cancelada: "Cancelada / não realizada" };

function Stat({ label, value, tone }: { label: string; value: string; tone?: "good" | "bad" }) {
  return (
    <div className="rounded-xl bg-muted/40 p-3">
      <p className="text-xs text-muted-foreground">{label}</p>
      <p className={`text-lg font-bold ${tone === "good" ? "text-emerald-700" : tone === "bad" ? "text-destructive" : "text-primary"}`}>{value}</p>
    </div>
  );
}

export default async function PackageFinancePage({
  params,
  searchParams,
}: {
  params: Promise<{ entity: string; id: string }>;
  searchParams: Promise<{ aba?: string }>;
}) {
  const { entity, id } = await params;
  if (entity !== "pacotes") notFound();
  await requireAdmin();
  const data = await loadPackageFinance(await createClient(), id);
  if (!data) notFound();
  const { pkg, finance, price, sales, rooms, providers, cancelled } = data;
  const kind = String(pkg.kind ?? "renantur");
  const aba = (await searchParams).aba ?? (kind === "operadora" ? "operadora" : "custos");
  const packageId = Number(id);

  let body: React.ReactNode = null;
  if (kind === "renantur" && aba === "custos") {
    body = <CostsEditor packageId={packageId} expenses={finance.expenses} lodging={finance.lodging} pricing={finance.pricing} providers={providers} />;
  } else if (kind === "renantur" && aba === "preco") {
    body = <PricingEditor packageId={packageId} expenses={finance.expenses} lodging={finance.lodging} pricing={finance.pricing} currentPrice={price} />;
  } else if (kind === "renantur") {
    const r = tripResult({ sales, expenses: finance.expenses, lodging: finance.lodging, pricing: finance.pricing, rooms, adjustments: finance.adjustments });
    body = (
      <div className="space-y-5">
        <p className="text-sm text-muted-foreground">
          Situação: <strong>{STATUS[finance.status]}</strong> · {sales.length} venda(s) ativa(s), {r.pax} passageiro(s){cancelled ? ` · ${cancelled} venda(s) cancelada(s) fora do cálculo` : ""}
        </p>
        <div className="grid gap-3 sm:grid-cols-4">
          <Stat label="Vendas efetivas" value={brl(r.revenue)} />
          <Stat label="Custos previstos" value={brl(r.planned)} />
          <Stat label="Custos realizados (ou previstos se pendentes)" value={brl(r.realized)} />
          <Stat label="Ajustes e devoluções" value={brl(r.adjustments)} />
          <Stat label="Lucro estimado (com custos previstos)" value={brl(r.estimated)} tone={r.estimated >= 0 ? "good" : "bad"} />
          <Stat label={finance.status === "realizada" ? "Resultado final" : "Resultado com realizados"} value={`${r.final >= 0 ? "Lucro" : "Prejuízo"} ${brl(Math.abs(r.final))}`} tone={r.final >= 0 ? "good" : "bad"} />
          <Stat label="Margem efetiva" value={pct(r.margin)} />
        </div>
        {r.pending > 0 && (
          <p className="flex items-center gap-2 text-sm text-amber-700">
            <TriangleAlert className="size-4" /> {r.pending} despesa(s) ainda sem valor realizado — o resultado usa o previsto para elas.
          </p>
        )}
        {r.halfEmpty > 0 && (
          <p className="flex items-center gap-2 text-sm text-amber-700">
            <TriangleAlert className="size-4" /> {r.halfEmpty} quarto(s) duplo com um só ocupante no rooming list — a ocupação incompleta aumenta o custo.
          </p>
        )}
        <ClosingEditor packageId={packageId} status={finance.status} closedAt={finance.closed_at} adjustments={finance.adjustments} />
      </div>
    );
  } else if (aba === "ganhos") {
    const commissions = sales.map((s) => s.commission).filter(Boolean) as { amount: number; base: number }[];
    const r = operatorResult(finance.operator, commissions, finance.receipts, price);
    body = (
      <div className="space-y-5">
        <div className="grid gap-3 sm:grid-cols-5">
          <Stat label="Total vendido (base)" value={brl(r.sold)} />
          <Stat label="Comissão gerada" value={brl(r.generated)} tone="good" />
          <Stat label="Comissão recebida" value={brl(r.received)} />
          <Stat label="A receber" value={brl(r.toReceive)} tone={r.toReceive > 0 ? "bad" : undefined} />
          <Stat label={`Potencial do bloqueio (${finance.operator.block ?? 0} vagas)`} value={brl(r.potential)} />
        </div>
        <div className="overflow-x-auto rounded-xl border">
          <table className="w-full text-sm">
            <thead className="bg-muted/50 text-left text-xs">
              <tr><th className="p-2">Venda</th><th className="p-2">Cliente</th><th className="p-2">Data</th><th className="p-2">Passageiros</th><th className="p-2">Valor</th><th className="p-2">Base</th><th className="p-2">%</th><th className="p-2">Comissão</th></tr>
            </thead>
            <tbody>
              {sales.length === 0 && <tr><td colSpan={8} className="p-3 text-muted-foreground">Nenhuma venda confirmada.</td></tr>}
              {sales.map((s) => (
                <tr key={s.id} className="border-t">
                  <td className="p-2"><Link className="underline" href={`/admin/contratos/${s.id}/edit`}>nº {s.id}</Link></td>
                  <td className="p-2">{s.client}</td>
                  <td className="p-2">{s.date.split("-").reverse().join("/")}</td>
                  <td className="p-2">{s.passengers.filter((p) => !p.lap).length}</td>
                  <td className="p-2">{brl(s.total_value)}</td>
                  <td className="p-2">{s.commission ? brl(Number(s.commission.base)) : "—"}</td>
                  <td className="p-2">{s.commission ? `${Number(s.commission.pct)}%` : "—"}</td>
                  <td className="p-2">{s.commission ? brl(Number(s.commission.amount)) : "sem registro"}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <ReceiptsEditor packageId={packageId} receipts={finance.receipts} />
        <ClosingEditor packageId={packageId} status={finance.status} closedAt={finance.closed_at} adjustments={finance.adjustments} />
      </div>
    );
  } else {
    body = <OperatorEditor packageId={packageId} operator={finance.operator} price={price} providers={providers} />;
  }

  return (
    <FadeIn className="mx-auto max-w-5xl">
      <Link href={`/admin/pacotes?tipo=${kind}`} className="mb-4 inline-flex items-center gap-1 text-sm font-medium text-muted-foreground hover:text-primary">
        <ChevronLeft className="size-4" /> {kind === "operadora" ? "Pacotes de Operadoras" : "Pacotes Renantur"}
      </Link>
      <h1 className="mb-1 font-display text-[34px] font-bold leading-none text-primary">{String(pkg.name)}</h1>
      <p className="mb-5 text-sm text-muted-foreground">
        Saída {pkg.departure ? String(pkg.departure).split("-").reverse().join("/") : "—"} · Restrito a administradores
      </p>
      <PackageTabs id={id} kind={kind} active={aba} admin />
      <Card>
        <CardContent className="p-6 lg:p-8">{body}</CardContent>
      </Card>
    </FadeIn>
  );
}
