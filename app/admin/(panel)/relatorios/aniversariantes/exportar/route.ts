import { createClient } from "@/lib/supabase/server";
import { allBirthdays, br, dayMonth, tripBirthdays } from "@/lib/admin/birthday-data";
import { exportTable } from "@/lib/admin/export";

export const runtime = "nodejs";

export async function GET(req: Request) {
  const url = new URL(req.url);
  const q = Object.fromEntries(url.searchParams);
  const supabase = await createClient();
  const { data: s } = await supabase.from("site_settings").select("logo_url").eq("id", 1).single();
  const trip = q.aba === "viagem" && q.viagem ? await tripBirthdays(supabase, q.viagem) : null;
  const data = trip ?? (await allBirthdays(supabase, q));
  const guide = q.guia === "1";
  const rows = data.list.map((b) =>
    guide
      ? [b.name, dayMonth(b.date) + (b.feb29 && b.date.endsWith("02-28") ? " (nasc. 29/02)" : ""), `${b.age} anos`]
      : [b.name + (b.note ? ` (${b.note})` : ""), br(b.date) + (b.feb29 && b.date.endsWith("02-28") ? " (nasc. 29/02)" : ""), `${b.age} anos`, b.phone || "—"],
  );
  return exportTable(
    req,
    trip ? `aniversariantes-viagem-${q.viagem}` : "aniversariantes",
    {
      title: guide ? "Aniversariantes da viagem — guia" : "Aniversariantes",
      subtitle: `${data.title} · ${data.list.length} aniversariante(s)`,
      columns: guide ? ["Nome", "Aniversário", "Idade que completa"] : ["Nome", "Aniversário", "Idade que completa", "Telefone / WhatsApp"],
      rows,
      widths: guide ? [3, 1.2, 1.2] : [3, 1.4, 1.2, 1.6],
    },
    s?.logo_url,
  );
}
