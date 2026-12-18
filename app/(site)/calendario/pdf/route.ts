import { NextResponse } from "next/server";
import { renderToBuffer } from "@react-pdf/renderer";
import { getPackages, getSettings } from "@/lib/queries";
import { mergeSettings } from "@/lib/site-settings";
import { registerBrandFonts } from "@/lib/pdf/brand";
import { CalendarPdf } from "@/lib/pdf/calendar-pdf";
import { slugify } from "@/components/site/package-card";
import {
  MONTHS,
  calendarEntries,
  destinationOf,
  entriesInPeriod,
  modalityLabel,
  modalityOf,
  paymentLines,
  periodLabel,
} from "@/lib/vitrines";

export const runtime = "nodejs";

const int = (v: string | null) => (v && /^\d+$/.test(v) ? Number(v) : undefined);
const pad = (n: number) => String(n).padStart(2, "0");

/** PDF do calendário: ?ano=2027 (ano), &mes=1 (mês) e &dia=15 (dia). &download=1 baixa em vez de abrir. */
export async function GET(req: Request) {
  const url = new URL(req.url);
  const year = int(url.searchParams.get("ano"));
  if (!year || year < 2000 || year > 2100) return new NextResponse("Ano inválido", { status: 400 });
  const monthRaw = int(url.searchParams.get("mes"));
  const month = monthRaw && monthRaw >= 1 && monthRaw <= 12 ? monthRaw : undefined;
  const dayRaw = int(url.searchParams.get("dia"));
  const day = month && dayRaw && dayRaw >= 1 && dayRaw <= 31 ? dayRaw : undefined;

  const [rows, settingsRow] = await Promise.all([getPackages(), getSettings()]);
  const settings = mergeSettings(settingsRow);
  const entries = entriesInPeriod(calendarEntries(rows ?? []), { year, month, day });

  const lastDay = month ? new Date(Date.UTC(year, month, 0)).getUTCDate() : 31;
  const title = day
    ? `Calendário de viagens | ${pad(day)}/${pad(month!)}/${year}`
    : month
      ? `Calendário de viagens | ${MONTHS[month - 1]} ${year}`
      : `Calendário de viagens | ${year}`;
  const period = day
    ? `${pad(day)}/${pad(month!)}/${year}`
    : month
      ? `01/${pad(month)} a ${lastDay}/${pad(month)}/${year}`
      : `01/01 a 31/12/${year}`;

  const origin = url.origin;
  registerBrandFonts(origin);
  const site = origin.includes("localhost") ? "renantur.com.br" : origin;
  const buffer = await renderToBuffer(
    CalendarPdf({
      logoUrl: `${origin}/assets/renantur-logo.png`,
      title,
      period,
      contact: [settings.phone, settings.email, site.replace(/^https?:\/\//, "")].filter(Boolean).join(" · "),
      items: entries.map((e) => ({
        period: periodLabel(e.start, e.end),
        name: String(e.pkg.name ?? ""),
        destination: destinationOf(e.pkg),
        modality: modalityLabel(modalityOf(e.pkg)),
        ...paymentLines(e.pkg),
        url: `${origin}/pacotes/${slugify(e.pkg)}`,
      })),
    }),
  );

  const file = `calendario-renantur-${year}${month ? `-${pad(month)}` : ""}${day ? `-${pad(day)}` : ""}.pdf`;
  return new NextResponse(buffer as unknown as BodyInit, {
    headers: {
      "Content-Type": "application/pdf",
      "Content-Disposition": `${url.searchParams.get("download") ? "attachment" : "inline"}; filename="${file}"`,
      "Cache-Control": "no-store",
    },
  });
}
