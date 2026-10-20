import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { isAdmin } from "@/lib/admin/auth";
import { buildReport } from "@/lib/admin/finance-report";
import { exportTable } from "@/lib/admin/export";

export const runtime = "nodejs";

export async function GET(req: Request) {
  if (!(await isAdmin())) return new NextResponse("Acesso restrito a administradores", { status: 403 });
  const q = Object.fromEntries(new URL(req.url).searchParams);
  const supabase = await createClient();
  const [report, { data: s }] = await Promise.all([
    buildReport(supabase, q),
    supabase.from("site_settings").select("logo_url").eq("id", 1).single(),
  ]);
  return exportTable(req, `financeiro-${q.relatorio ?? "viagens"}`, { ...report, subtitle: `${report.subtitle} · ${report.note}` }, s?.logo_url);
}
