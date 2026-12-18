import type { Metadata } from "next";
import { ArrowRight, CalendarDays } from "lucide-react";
import { getPackages, getSettings } from "@/lib/queries";
import { mergeSettings } from "@/lib/site-settings";
import { Link } from "@/components/site/router-shim";
import { slugify } from "@/components/site/package-card";
import { CalendarExport } from "@/components/site/calendar-export";
import {
  MONTHS,
  calendarEntries,
  calendarYears,
  destinationOf,
  entriesInPeriod,
  modalityLabel,
  modalityOf,
  paymentLines,
  periodLabel,
  todayBR,
} from "@/lib/vitrines";

export const metadata: Metadata = {
  title: "Calendário de viagens | Renantur Viagens",
  description: "Todas as saídas da Renantur por ano e mês, com datas, destinos e valores. Baixe ou imprima o calendário.",
};

const WEEK = ["D", "S", "T", "Q", "Q", "S", "S"];
const int = (v: string | undefined) => (v && /^\d+$/.test(v) ? Number(v) : null);

export default async function CalendarioPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | undefined>>;
}) {
  const sp = await searchParams;
  const [rows, settingsRow] = await Promise.all([getPackages(), getSettings()]);
  const settings = mergeSettings(settingsRow);
  const entries = calendarEntries(rows ?? []);
  const years = calendarYears(entries);

  const [ty, tm] = todayBR().split("-").map(Number);
  const reqYear = int(sp.ano);
  const year = reqYear && reqYear >= 2000 && reqYear <= 2100 ? reqYear : (years.find((y) => y >= ty) ?? years.at(-1) ?? ty);
  const yearEntries = entriesInPeriod(entries, { year });
  const reqMonth = int(sp.mes);
  const month =
    reqMonth && reqMonth >= 1 && reqMonth <= 12
      ? reqMonth
      : (yearEntries.find((e) => year > ty || e.m >= tm)?.m ?? yearEntries[0]?.m ?? (year === ty ? tm : 1));
  const monthEntries = entriesInPeriod(entries, { year, month });
  const reqDay = int(sp.dia);
  const day = reqDay && monthEntries.some((e) => e.d === reqDay) ? reqDay : null;
  const shown = day ? entriesInPeriod(entries, { year, month, day }) : monthEntries;

  const yearList = years.includes(year) ? years : [...years, year].sort((a, b) => a - b);
  const daysWith = new Set(monthEntries.map((e) => e.d));
  const firstWeekday = new Date(Date.UTC(year, month - 1, 1)).getUTCDay();
  const daysInMonth = new Date(Date.UTC(year, month, 0)).getUTCDate();
  const q = (p: { ano?: number; mes?: number; dia?: number }) =>
    `/calendario?${new URLSearchParams(Object.entries(p).filter(([, v]) => v).map(([k, v]) => [k, String(v)])).toString()}`;

  return (
    <div className="min-h-screen bg-background">
      <div className="container mx-auto px-5 pb-8 pt-36 xl:px-10">
        <p className="editorial-label mb-3 flex items-center gap-2 text-accent">
          <CalendarDays size={14} /> Programação
        </p>
        <h1 className="mb-3 font-display text-4xl font-bold leading-tight text-primary md:text-6xl">
          Calendário de <span className="text-[#00a88c]">viagens {year}</span>
        </h1>
        <p className="max-w-xl text-base leading-relaxed text-foreground/50 md:text-lg">
          Escolha o ano e o mês e planeje sua próxima viagem. Toque em um dia com saída para ver os detalhes.
        </p>
      </div>

      <div className="container mx-auto px-5 pb-20 xl:px-10">
        <div className="rounded-3xl border border-black/5 bg-white p-5 shadow-xl shadow-primary/5 md:p-8">
          {/* Ano */}
          <p className="mb-2 text-sm font-semibold text-primary/60">Ano da viagem</p>
          <div className="mb-6 flex flex-wrap gap-2">
            {yearList.map((y) => (
              <Link
                key={y}
                to={q({ ano: y })}
                className={`rounded-xl px-6 py-2.5 text-base font-bold transition-colors ${
                  y === year ? "bg-[#00a88c] text-white" : "border border-black/10 text-primary hover:border-[#00a88c]/50"
                }`}
              >
                {y}
              </Link>
            ))}
          </div>

          {/* Meses */}
          <div className="grid grid-cols-3 gap-2 sm:grid-cols-4 lg:grid-cols-6">
            {MONTHS.map((name, i) => {
              const m = i + 1;
              const count = yearEntries.filter((e) => e.m === m).length;
              return (
                <Link
                  key={name}
                  to={q({ ano: year, mes: m })}
                  className={`flex items-center justify-center gap-1.5 rounded-xl border px-2 py-2.5 text-sm font-medium transition-colors ${
                    m === month
                      ? "border-[#00a88c] bg-[#00a88c]/10 font-semibold text-[#00806b]"
                      : count
                        ? "border-black/10 text-primary hover:border-[#00a88c]/50"
                        : "border-black/5 text-primary/40 hover:text-primary/70"
                  }`}
                >
                  {name}
                  {count > 0 && <span className="rounded-full bg-accent px-1.5 text-[11px] font-bold leading-5 text-white">{count}</span>}
                </Link>
              );
            })}
          </div>

          <div className="my-7 h-px bg-black/5" />

          <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.15fr)]">
            {/* Dias do mês */}
            <div>
              <h2 className="font-display text-2xl font-bold text-primary">
                {MONTHS[month - 1]} de {year}
              </h2>
              <p className="mb-4 mt-1 text-sm text-primary/50">
                {monthEntries.length ? "Toque em um dia destacado ou veja todo o mês." : "Nenhuma saída publicada neste mês."}
              </p>
              <div className="grid grid-cols-7 gap-1 text-center">
                {WEEK.map((w, i) => (
                  <span key={i} className="py-1 text-xs font-semibold text-primary/40">{w}</span>
                ))}
                {Array.from({ length: firstWeekday }, (_, i) => <span key={`b${i}`} />)}
                {Array.from({ length: daysInMonth }, (_, i) => {
                  const d = i + 1;
                  if (!daysWith.has(d)) {
                    return <span key={d} className="py-2 text-sm text-primary/45">{d}</span>;
                  }
                  return (
                    <Link
                      key={d}
                      to={q({ ano: year, mes: month, dia: d })}
                      aria-label={`Saídas em ${d} de ${MONTHS[month - 1]}`}
                      className={`rounded-lg py-2 text-sm font-bold transition-colors ${
                        d === day ? "bg-[#00a88c] text-white" : "bg-[#00a88c]/12 text-[#00806b] hover:bg-[#00a88c]/25"
                      }`}
                    >
                      {d}
                    </Link>
                  );
                })}
              </div>
            </div>

            {/* Saídas */}
            <div className="rounded-2xl bg-[#f4f6f9] p-5">
              <div className="mb-3 flex items-center justify-between gap-3">
                <h3 className="font-display text-lg font-bold text-primary">
                  {day ? `Saídas em ${String(day).padStart(2, "0")}/${String(month).padStart(2, "0")}/${year}` : `Saídas de ${MONTHS[month - 1].toLowerCase()}`}
                </h3>
                {day && (
                  <Link to={q({ ano: year, mes: month })} className="shrink-0 text-sm font-semibold text-[#00806b] hover:underline">
                    Ver todo o mês
                  </Link>
                )}
              </div>
              {shown.length === 0 && (
                <p className="text-sm text-primary/55">
                  Ainda não há viagens publicadas para este período.{" "}
                  <a href={settings.whatsapp} target="_blank" rel="noopener noreferrer" className="font-semibold text-[#00806b] hover:underline">
                    Consulte a Renantur pelo WhatsApp.
                  </a>
                </p>
              )}
              <ul className="space-y-3">
                {shown.map((e) => {
                  const pay = paymentLines(e.pkg);
                  return (
                    <li key={String(e.pkg.id) + e.start} className="rounded-xl bg-white p-4 shadow-sm">
                      <p className="text-xs font-semibold text-[#00806b]">{periodLabel(e.start, e.end)}</p>
                      <p className="mt-0.5 font-display text-base font-bold text-primary">{String(e.pkg.name ?? "")}</p>
                      <p className="text-xs text-primary/55">
                        {destinationOf(e.pkg)}
                        {modalityLabel(modalityOf(e.pkg)) && ` · ${modalityLabel(modalityOf(e.pkg))}`}
                      </p>
                      <dl className="mt-3 grid grid-cols-1 gap-x-4 gap-y-1.5 text-xs sm:grid-cols-3">
                        <div><dt className="text-primary/45">À vista</dt><dd className="font-semibold text-primary">{pay.avista}</dd></div>
                        <div><dt className="text-primary/45">Cartão de crédito</dt><dd className="font-semibold text-primary">{pay.cartao}</dd></div>
                        <div><dt className="text-primary/45">Carnê</dt><dd className="font-semibold text-primary">{pay.carne}</dd></div>
                      </dl>
                      <Link to={`/pacotes/${slugify(e.pkg)}`} className="mt-3 inline-flex items-center gap-1 text-sm font-semibold text-accent hover:underline">
                        Ver detalhes do pacote <ArrowRight size={14} />
                      </Link>
                    </li>
                  );
                })}
              </ul>
            </div>
          </div>

          <div className="my-7 h-px bg-black/5" />

          <CalendarExport year={year} month={month} day={day} />
        </div>
      </div>
    </div>
  );
}
