import { FileDown, FileSpreadsheet, Lock } from "lucide-react";
import { createClient } from "@/lib/supabase/server";
import { requireAdmin } from "@/lib/admin/auth";
import { buildReport, REPORTS, type ReportQuery } from "@/lib/admin/finance-report";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { FadeIn } from "@/components/admin/fade-in";

const selectCls = "h-9 rounded-md border bg-background px-3 text-sm";

export default async function FinanceiroPage({ searchParams }: { searchParams: Promise<ReportQuery> }) {
  await requireAdmin();
  const q = await searchParams;
  const report = await buildReport(await createClient(), q);
  const year = new Date().getFullYear();
  const query = new URLSearchParams(Object.entries(q).filter(([, v]) => v) as [string, string][]).toString();

  return (
    <FadeIn className="space-y-5">
      <div>
        <h1 className="font-display text-[34px] font-bold leading-none text-primary">Financeiro</h1>
        <p className="mt-2 flex items-center gap-1 text-sm text-muted-foreground">
          <Lock className="size-3.5" /> Visível somente para administradores · lucro, prejuízo, comissões e fechamentos
        </p>
      </div>
      <form className="flex flex-wrap items-end gap-2">
        <select name="relatorio" defaultValue={q.relatorio ?? "viagens"} className={selectCls} aria-label="Relatório">
          {REPORTS.map(([k, l]) => <option key={k} value={k}>{l}</option>)}
        </select>
        <select name="tipo" defaultValue={q.tipo ?? "todas"} className={selectCls} aria-label="Tipo de pacote">
          <option value="todas">Todas</option>
          <option value="renantur">Renantur</option>
          <option value="operadora">Operadoras</option>
        </select>
        <select name="ano" defaultValue={q.ano ?? String(year)} className={selectCls} aria-label="Ano (fechamento mensal)">
          {[year + 1, year, year - 1, year - 2].map((y) => <option key={y}>{y}</option>)}
        </select>
        <Button type="submit">Gerar</Button>
        <div className="ml-auto flex gap-2">
          <Button asChild variant="outline">
            <a href={`/admin/relatorios/financeiro/exportar?${query}`} target="_blank" rel="noopener noreferrer"><FileDown className="size-4" /> PDF</a>
          </Button>
          <Button asChild variant="outline">
            <a href={`/admin/relatorios/financeiro/exportar?${query}${query ? "&" : ""}formato=csv`}><FileSpreadsheet className="size-4" /> Excel</a>
          </Button>
        </div>
      </form>
      <Card>
        <CardContent className="space-y-3 p-6">
          <div>
            <p className="text-lg font-semibold">{report.title}</p>
            <p className="text-sm text-muted-foreground">{report.subtitle}</p>
          </div>
          <div className="overflow-x-auto rounded-xl border">
            <table className="w-full text-sm">
              <thead className="bg-muted/50 text-left text-xs">
                <tr>{report.columns.map((c) => <th key={c} className="p-2">{c}</th>)}</tr>
              </thead>
              <tbody>
                {report.rows.length === 0 && (
                  <tr><td colSpan={report.columns.length} className="p-4 text-muted-foreground">Nenhum dado para este filtro. Cadastre custos ou comissões nos pacotes.</td></tr>
                )}
                {report.rows.map((r, i) => (
                  <tr key={i} className="border-t">
                    {r.map((c, j) => (
                      <td key={j} className={`p-2 ${String(c).startsWith("Prejuízo") ? "text-destructive" : String(c).startsWith("Lucro") ? "text-emerald-700" : ""}`}>{c}</td>
                    ))}
                  </tr>
                ))}
                {report.total && (
                  <tr className="border-t bg-muted/40 font-semibold">{report.total.map((c, j) => <td key={j} className="p-2">{c}</td>)}</tr>
                )}
              </tbody>
            </table>
          </div>
          <p className="text-xs text-muted-foreground">{report.note}</p>
        </CardContent>
      </Card>
    </FadeIn>
  );
}
