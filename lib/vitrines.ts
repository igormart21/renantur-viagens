/**
 * Classificação dos pacotes nas vitrines do site (menu, Ofertas, Calendário).
 * Funções puras, sem dependências: usadas no servidor, no menu (cliente) e nos testes.
 */

type Pkg = Record<string, unknown>;

export const MODALITIES = [
  { value: "bate-volta", label: "Bate e volta", short: "Bate e volta", menu: "Bate e volta" },
  { value: "rodoviaria", label: "Excursão rodoviária em grupo", short: "Excursão", menu: "Excursões rodoviárias em grupo" },
  { value: "aerea", label: "Excursão aérea em grupo", short: "Aéreo", menu: "Excursões aéreas em grupo" },
  { value: "internacional", label: "Excursão internacional em grupo", short: "Internacional", menu: "Excursões internacionais em grupo" },
  { value: "pacote", label: "Pacote (sem grupo)", short: "Pacote", menu: "Pacotes" },
  { value: "cruzeiro", label: "Cruzeiro marítimo", short: "Cruzeiro", menu: "Cruzeiros marítimos" },
] as const;

/** Modalidades que formam o menu "Excursões Renantur" (grupos próprios). */
export const GROUP_MODALITIES = ["bate-volta", "rodoviaria", "aerea", "internacional"];

const str = (v: unknown) => (v == null ? "" : String(v).trim());

export function modalityOf(pkg: Pkg): string {
  const m = str(pkg.modality);
  if (m) return m;
  // pacotes antigos (antes da migração 0013): deduz pela categoria
  const c = str(pkg.category);
  if (c === "Cruzeiros") return "cruzeiro";
  if (str(pkg.kind) === "operadora") return "pacote";
  if (c === "Rodoviários") return "rodoviaria";
  if (c === "Internacional") return "internacional";
  if (c === "Aéreos") return "aerea";
  return "pacote";
}

export function scopeOf(pkg: Pkg): string {
  const s = str(pkg.scope);
  if (s) return s;
  return str(pkg.category) === "Internacional" ? "internacional" : "nacional";
}

export const destinationOf = (pkg: Pkg) => str(pkg.destination) || str(pkg.location);

export function modalityLabel(value: string, kind: "label" | "short" | "menu" = "label") {
  return MODALITIES.find((m) => m.value === value)?.[kind] ?? "";
}

/** Data de hoje (YYYY-MM-DD) no fuso de Brasília. */
export function todayBR(now = new Date()) {
  return now.toLocaleDateString("en-CA", { timeZone: "America/Sao_Paulo" });
}

/** Oferta vigente: marcada e sem data de término, ou com término hoje ou depois. */
export function isActiveOffer(pkg: Pkg, today = todayBR()) {
  if (pkg.is_offer !== true) return false;
  const until = str(pkg.offer_until);
  return !until || until >= today;
}

export type PackageFilter = {
  modalidade?: string;
  escopo?: string;
  destino?: string;
  origem?: string;
};

/** Filtro das listagens do menu (/pacotes?modalidade=&escopo=&destino=&origem=). */
export function filterPackages<T extends Pkg>(pkgs: T[], f: PackageFilter): T[] {
  return pkgs.filter((p) => {
    const mod = modalityOf(p);
    if (f.origem === "renantur" && (str(p.kind) || "renantur") !== "renantur") return false;
    if (f.origem === "renantur" && !f.modalidade && !GROUP_MODALITIES.includes(mod)) return false;
    if (f.modalidade && mod !== f.modalidade) return false;
    // "Pacotes nacionais/internacionais" não misturam cruzeiros (têm menu próprio)
    if (f.escopo && (scopeOf(p) !== f.escopo || mod === "cruzeiro")) return false;
    if (f.destino && destinationOf(p).toLowerCase() !== f.destino.toLowerCase()) return false;
    return true;
  });
}

/** Destinos distintos de um escopo, em ordem alfabética (submenus de Pacotes nacionais/internacionais). */
export function destinationsFor(pkgs: Pkg[], escopo: string): string[] {
  const set = new Map<string, string>();
  for (const p of filterPackages(pkgs, { escopo })) {
    const d = destinationOf(p);
    if (d && !set.has(d.toLowerCase())) set.set(d.toLowerCase(), d);
  }
  return [...set.values()].sort((a, b) => a.localeCompare(b, "pt-BR"));
}

/* ------------------------------------------------------------------ */
/* Calendário                                                          */
/* ------------------------------------------------------------------ */

export const MONTHS = [
  "Janeiro", "Fevereiro", "Março", "Abril", "Maio", "Junho",
  "Julho", "Agosto", "Setembro", "Outubro", "Novembro", "Dezembro",
];

const ISO = /^(\d{4})-(\d{2})-(\d{2})$/;

/** "2027-01-15" → { y: 2027, m: 1, d: 15 } sem passar por Date (evita o dia anterior em UTC-3). */
export function parseISO(value: unknown) {
  const m = ISO.exec(str(value).slice(0, 10));
  return m ? { y: Number(m[1]), m: Number(m[2]), d: Number(m[3]) } : null;
}

export type CalendarEntry<T extends Pkg = Pkg> = {
  pkg: T;
  start: string; // YYYY-MM-DD
  end: string; // YYYY-MM-DD ou ""
  y: number;
  m: number;
  d: number;
};

/** Saídas publicadas no calendário (ativas, marcadas e com data de saída), em ordem cronológica. */
export function calendarEntries<T extends Pkg>(pkgs: T[]): CalendarEntry<T>[] {
  const out: CalendarEntry<T>[] = [];
  for (const pkg of pkgs) {
    if (pkg.in_calendar === false || pkg.active === false) continue;
    const start = parseISO(pkg.departure);
    if (!start) continue;
    out.push({
      pkg,
      start: str(pkg.departure).slice(0, 10),
      end: parseISO(pkg.return_date) ? str(pkg.return_date).slice(0, 10) : "",
      ...start,
    });
  }
  return out.sort((a, b) => a.start.localeCompare(b.start) || str(a.pkg.name).localeCompare(str(b.pkg.name)));
}

export const calendarYears = (entries: CalendarEntry[]) => [...new Set(entries.map((e) => e.y))].sort((a, b) => a - b);

/** Recorte por ano, mês (1-12) ou dia. A viagem entra no período da data de SAÍDA. */
export function entriesInPeriod<T extends Pkg>(entries: CalendarEntry<T>[], p: { year: number; month?: number; day?: number }) {
  return entries.filter((e) => e.y === p.year && (!p.month || e.m === p.month) && (!p.month || !p.day || e.d === p.day));
}

const dm = (iso: string) => {
  const p = parseISO(iso);
  return p ? `${String(p.d).padStart(2, "0")}/${String(p.m).padStart(2, "0")}` : "";
};

/** "15 a 22/01/2027", "30/01 a 05/02/2027" ou "15/01/2027". */
export function periodLabel(start: string, end: string) {
  const a = parseISO(start);
  const b = parseISO(end);
  if (!a) return "";
  if (!b || end === start) return `${dm(start)}/${a.y}`;
  if (a.y !== b.y) return `${dm(start)}/${a.y} a ${dm(end)}/${b.y}`;
  if (a.m === b.m) return `${String(a.d).padStart(2, "0")} a ${dm(end)}/${b.y}`;
  return `${dm(start)} a ${dm(end)}/${b.y}`;
}

/** Condições de pagamento para o calendário/PDF ("Sob consulta" quando não informado). */
export function paymentLines(pkg: Pkg) {
  const total = str(pkg.total);
  const cardN = Number(pkg.card_installments) || 0;
  const cardV = str(pkg.card_monthly);
  const carneN = Number(pkg.installments) || 0;
  const carneV = str(pkg.monthly);
  const entry = str(pkg.entry);
  return {
    avista: total ? `R$ ${total}` : "Sob consulta",
    cartao: cardN > 0 && cardV ? `${cardN}x de R$ ${cardV}` : "Sob consulta",
    carne: carneN > 0 && carneV ? `${entry ? `Entrada R$ ${entry} + ` : "Sem entrada + "}${carneN}x de R$ ${carneV}` : "Sob consulta",
  };
}
