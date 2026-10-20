import Link from "next/link";
import { Plus } from "lucide-react";
import { createClient } from "@/lib/supabase/server";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import { providerCategories } from "@/lib/providers";
import { Button } from "@/components/ui/button";
import { FadeIn } from "@/components/admin/fade-in";
import { ProvidersList } from "@/components/admin/providers-list";

export default async function PrestadoresPage({ searchParams }: { searchParams: Promise<{ salvo?: string }> }) {
  const saved = (await searchParams).salvo === "1";
  let rows: (Record<string, unknown> & { id: number })[] = [];
  if (isSupabaseConfigured) {
    const { data } = await (await createClient()).from("providers").select("*").order("name");
    rows = (data ?? []) as typeof rows;
  }
  return (
    <FadeIn>
      <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="font-display text-[34px] font-bold leading-none text-primary">Prestadores e Fornecedores</h1>
          <p className="text-sm text-muted-foreground">Guias, hotéis, transportadoras, receptivos e demais parceiros.</p>
        </div>
        <Button asChild>
          <Link href="/admin/prestadores/new"><Plus className="size-4" /> Novo prestador</Link>
        </Button>
      </div>
      {saved && <p className="mb-4 rounded-lg bg-emerald-50 p-3 text-sm text-emerald-800">Prestador salvo com sucesso.</p>}
      <ProvidersList providers={rows} categories={providerCategories(rows)} />
    </FadeIn>
  );
}
