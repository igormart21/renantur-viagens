import Link from "next/link";
import { Cake, FileDown, FileSpreadsheet, MessageCircle, TriangleAlert, UserRound } from "lucide-react";
import { createClient } from "@/lib/supabase/server";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import { allBirthdays, br, today, tripBirthdays, type BirthdayQuery } from "@/lib/admin/birthday-data";
import { whatsappHref } from "@/lib/whatsapp";
import type { Birthday } from "@/lib/birthdays";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { FadeIn } from "@/components/admin/fade-in";

const MONTHS = ["Janeiro", "Fevereiro", "Março", "Abril", "Maio", "Junho", "Julho", "Agosto", "Setembro", "Outubro", "Novembro", "Dezembro"];
const FILTERS = [
  ["hoje", "Hoje"],
  ["7dias", "Próximos 7 dias"],
  ["mes", "Este mês"],
  ["mesx", "Selecionar mês"],
  ["periodo", "Escolher período"],
];
const selectCls = "h-9 rounded-md border bg-background px-3 text-sm";

function BirthdayTable({ list, empty }: { list: Birthday[]; empty: string }) {
  if (list.length === 0) return <p className="rounded-xl bg-muted/40 p-6 text-center text-sm text-muted-foreground">{empty}</p>;
  return (
    <div className="overflow-x-auto rounded-2xl border bg-background">
      <table className="w-full text-sm">
        <thead className="bg-muted/50 text-left text-xs">
          <tr>
            <th className="p-3">Nome</th>
            <th className="p-3">Aniversário</th>
            <th className="p-3">Idade que completa</th>
            <th className="p-3">Telefone / WhatsApp</th>
            <th className="p-3 text-right">Ações</th>
          </tr>
        </thead>
        <tbody>
          {list.map((b) => (
            <tr key={`${b.name}-${b.date}`} className="border-t">
              <td className="p-3">
                <p className="font-medium">{b.name}</p>
                {b.note && <p className="text-xs text-muted-foreground">{b.note}</p>}
              </td>
              <td className="p-3">
                {br(b.date)}
                {b.feb29 && b.date.endsWith("02-28") && <p className="text-xs text-muted-foreground">nascimento em 29/02</p>}
              </td>
              <td className="p-3">{b.age} anos</td>
              <td className="p-3">{b.phone || "—"}</td>
              <td className="p-3">
                <div className="flex justify-end gap-1">
                  {b.clientId && (
                    <Button asChild variant="ghost" size="icon" title="Abrir cadastro">
                      <Link href={`/admin/clientes/${b.clientId}/edit`}><UserRound className="size-4" /></Link>
                    </Button>
                  )}
                  {b.phone && (
                    <Button asChild variant="ghost" size="icon" title="Abrir WhatsApp">
                      <a href={whatsappHref(b.phone)} target="_blank" rel="noopener noreferrer"><MessageCircle className="size-4" /></a>
                    </Button>
                  )}
                </div>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function Exports({ query, guide }: { query: string; guide?: boolean }) {
  const href = (extra: string) => `/admin/relatorios/aniversariantes/exportar?${query}${extra}`;
  return (
    <div className="flex flex-wrap gap-2">
      <Button asChild size="sm" variant="outline">
        <a href={href("")} target="_blank" rel="noopener noreferrer"><FileDown className="size-4" /> PDF</a>
      </Button>
      {guide && (
        <Button asChild size="sm" variant="outline">
          <a href={href("&guia=1")} target="_blank" rel="noopener noreferrer"><FileDown className="size-4" /> PDF para o guia</a>
        </Button>
      )}
      <Button asChild size="sm" variant="outline">
        <a href={href("&formato=csv")}><FileSpreadsheet className="size-4" /> Excel</a>
      </Button>
    </div>
  );
}

export default async function AniversariantesPage({ searchParams }: { searchParams: Promise<BirthdayQuery> }) {
  const q = await searchParams;
  const tab = q.aba === "todos" || (!q.viagem && q.aba !== "viagem") ? "todos" : "viagem";
  if (!isSupabaseConfigured) return null;
  const supabase = await createClient();
  const { data: trips } = await supabase
    .from("packages")
    .select("id, name, departure")
    .gt("seats_used", 0)
    .order("departure", { ascending: true, nullsFirst: false });

  const tabCls = (active: boolean) =>
    `rounded-full px-4 py-2 text-sm font-medium ${active ? "bg-primary text-primary-foreground" : "bg-muted text-muted-foreground hover:text-foreground"}`;

  let body: React.ReactNode;
  if (tab === "viagem") {
    const data = q.viagem ? await tripBirthdays(supabase, q.viagem) : null;
    body = (
      <>
        <form className="flex flex-wrap gap-2">
          <input type="hidden" name="aba" value="viagem" />
          <select name="viagem" defaultValue={q.viagem ?? ""} className={`${selectCls} min-w-72`} aria-label="Viagem e saída">
            <option value="">Selecione a viagem e a saída…</option>
            {(trips ?? []).map((t) => (
              <option key={t.id} value={t.id}>{t.name} — saída {br(String(t.departure ?? ""))}</option>
            ))}
          </select>
          <Button type="submit">Consultar</Button>
        </form>
        {data?.noDate && <p className="text-sm text-amber-700">Esta viagem não tem data de saída cadastrada. Informe a data no pacote.</p>}
        {data && !data.noDate && (
          <>
            <div className="flex flex-wrap items-end justify-between gap-3">
              <div>
                <p className="font-semibold">{data.title}</p>
                <p className="text-sm text-muted-foreground">Total: {data.list.length} aniversariante(s) durante a viagem</p>
              </div>
              <Exports query={`aba=viagem&viagem=${q.viagem}`} guide />
            </div>
            <BirthdayTable list={data.list} empty="Nenhum passageiro faz aniversário durante esta viagem." />
            {data.missing > 0 && (
              <p className="flex items-center gap-2 text-sm text-amber-700">
                <TriangleAlert className="size-4" /> {data.missing} passageiro(s) sem data de nascimento na venda — complete o cadastro e atualize a venda.
              </p>
            )}
          </>
        )}
      </>
    );
  } else {
    const data = await allBirthdays(supabase, q);
    const query = new URLSearchParams({ aba: "todos", filtro: q.filtro ?? "hoje", ...(q.mes && { mes: q.mes }), ...(q.de && { de: q.de }), ...(q.ate && { ate: q.ate }) }).toString();
    body = (
      <>
        <form className="flex flex-wrap items-end gap-2">
          <input type="hidden" name="aba" value="todos" />
          <select name="filtro" defaultValue={q.filtro ?? "hoje"} className={selectCls} aria-label="Filtro">
            {FILTERS.map(([v, l]) => <option key={v} value={v}>{l}</option>)}
          </select>
          <select name="mes" defaultValue={q.mes ?? String(Number(today().slice(5, 7)))} className={selectCls} aria-label="Mês (para Selecionar mês)">
            {MONTHS.map((m, i) => <option key={m} value={i + 1}>{m}</option>)}
          </select>
          <label className="text-xs text-muted-foreground">De<Input type="date" name="de" defaultValue={q.de ?? ""} /></label>
          <label className="text-xs text-muted-foreground">Até<Input type="date" name="ate" defaultValue={q.ate ?? ""} /></label>
          <Button type="submit">Consultar</Button>
        </form>
        <p className="text-xs text-muted-foreground">O mês é usado em &quot;Selecionar mês&quot;; as datas, em &quot;Escolher período&quot;.</p>
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <p className="font-semibold">{data.title}</p>
            <p className="text-sm text-muted-foreground">Total: {data.list.length} aniversariante(s)</p>
          </div>
          <Exports query={query} />
        </div>
        <BirthdayTable list={data.list} empty="Nenhum aniversariante neste período." />
        {data.missing > 0 && (
          <p className="flex items-center gap-2 text-sm text-amber-700">
            <TriangleAlert className="size-4" /> {data.missing} pessoa(s) sem data de nascimento no cadastro.{" "}
            <Link href="/admin/clientes" className="underline">Completar cadastros</Link>
          </p>
        )}
      </>
    );
  }

  return (
    <FadeIn className="space-y-5">
      <div>
        <h1 className="flex items-center gap-2 font-display text-[34px] font-bold leading-none text-primary">
          <Cake className="size-7" /> Aniversariantes
        </h1>
        <p className="mt-2 text-sm text-muted-foreground">Use as datas de nascimento do cadastro de clientes e dependentes.</p>
      </div>
      <div className="flex gap-2">
        <Link href="/admin/relatorios/aniversariantes?aba=viagem" className={tabCls(tab === "viagem")}>Por viagem</Link>
        <Link href="/admin/relatorios/aniversariantes?aba=todos" className={tabCls(tab === "todos")}>Todos os clientes</Link>
      </div>
      <Card>
        <CardContent className="space-y-4 p-6">{body}</CardContent>
      </Card>
    </FadeIn>
  );
}
