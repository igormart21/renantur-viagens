import { NextResponse } from "next/server";
import { renderToBuffer } from "@react-pdf/renderer";
import { registerBrandFonts } from "@/lib/pdf/brand";
import { TablePdf, type TableData } from "@/lib/pdf/table-pdf";

/** CSV com ";" e BOM — abre com acentos e colunas separadas no Excel em português. */
export const csv = (rows: unknown[][]) =>
  "﻿" + rows.map((r) => r.map((c) => `"${String(c ?? "").replace(/"/g, '""')}"`).join(";")).join("\r\n");

/** Responde a mesma tabela em PDF (padrão) ou planilha (?formato=csv). */
export async function exportTable(req: Request, filename: string, data: TableData, logoUrl?: string | null) {
  const url = new URL(req.url);
  if (url.searchParams.get("formato") === "csv") {
    const rows = [[data.title], [data.subtitle], [], data.columns, ...data.rows, ...(data.total ? [data.total] : [])];
    return new NextResponse(csv(rows), {
      headers: { "Content-Type": "text/csv; charset=utf-8", "Content-Disposition": `attachment; filename="${filename}.csv"` },
    });
  }
  registerBrandFonts(url.origin);
  const buffer = await renderToBuffer(TablePdf({ ...data, logoUrl: logoUrl || `${url.origin}/assets/renantur-logo.png` }));
  return new NextResponse(buffer as unknown as BodyInit, {
    headers: { "Content-Type": "application/pdf", "Content-Disposition": `inline; filename="${filename}.pdf"` },
  });
}
