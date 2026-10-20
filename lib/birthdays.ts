/** Aniversariantes num período (datas ISO yyyy-mm-dd, limites incluídos). */
export type Person = { name: string; birthdate: string; phone?: string; clientId?: number; note?: string };
export type Birthday = Person & { date: string; age: number; feb29: boolean };

const leap = (y: number) => (y % 4 === 0 && y % 100 !== 0) || y % 400 === 0;
const iso = (y: number, m: number, d: number) => `${y}-${String(m).padStart(2, "0")}-${String(d).padStart(2, "0")}`;

/**
 * Compara dia e mês; a idade é a que a pessoa completa no ano da ocorrência.
 * 29/02 vira 28/02 em anos não bissextos (indicado em `feb29`). Funciona na virada de ano.
 * A mesma pessoa (nome + nascimento) aparece uma única vez por ocorrência.
 */
export function birthdaysBetween(people: Person[], start: string, end: string): Birthday[] {
  const seen = new Set<string>();
  const out: Birthday[] = [];
  for (const p of people) {
    const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(p.birthdate ?? "");
    if (!m) continue;
    const [by, bm, bd] = [Number(m[1]), Number(m[2]), Number(m[3])];
    for (let y = Number(start.slice(0, 4)); y <= Number(end.slice(0, 4)); y++) {
      const feb29 = bm === 2 && bd === 29;
      const date = iso(y, bm, feb29 && !leap(y) ? 28 : bd);
      const key = `${p.name.trim().toLowerCase()}|${p.birthdate}|${date}`;
      if (date < start || date > end || seen.has(key) || y < by) continue;
      seen.add(key);
      out.push({ ...p, date, age: y - by, feb29 });
    }
  }
  return out.sort((a, b) => a.date.localeCompare(b.date) || a.name.localeCompare(b.name));
}

/** Soma dias a uma data ISO (sem fuso). */
export function addDays(date: string, days: number) {
  const d = new Date(date + "T12:00:00Z");
  d.setUTCDate(d.getUTCDate() + days);
  return d.toISOString().slice(0, 10);
}

/** Último dia da viagem a partir da saída e da duração ("7 dias / 4 noites"). */
export function tripEnd(departure: string, duration: string) {
  const days = Number(/(\d+)\s*dia/i.exec(duration ?? "")?.[1]) || Number(/(\d+)\s*noite/i.exec(duration ?? "")?.[1]) + 1 || 1;
  return addDays(departure, days - 1);
}
