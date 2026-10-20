import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { isSupabaseConfigured } from "@/lib/supabase/config";

/** Administrador = e-mail cadastrado em admin_users (função is_admin no banco). */
export async function isAdmin() {
  if (!isSupabaseConfigured) return false;
  const supabase = await createClient();
  const { data } = await supabase.rpc("is_admin");
  return data === true;
}

/** Bloqueia páginas financeiras para quem não é administrador. */
export async function requireAdmin() {
  if (!(await isAdmin())) redirect("/admin?restrito=1");
}
