import Link from "next/link";
import { notFound } from "next/navigation";
import { ChevronLeft } from "lucide-react";
import { createClient } from "@/lib/supabase/server";
import { providerCategories } from "@/lib/providers";
import { Card, CardContent } from "@/components/ui/card";
import { FadeIn } from "@/components/admin/fade-in";
import { ProviderForm } from "@/components/admin/provider-form";

export default async function ProviderPage({ params }: { params: Promise<{ id: string }> }) {
  const supabase = await createClient();
  const { data: all } = await supabase.from("providers").select("id, category");
  const { id } = await params;
  const { data: record } = await supabase.from("providers").select("*").eq("id", id).single();
  if (!record) notFound();
  return (
    <FadeIn className="mx-auto max-w-3xl">
      <Link href="/admin/prestadores" className="mb-4 inline-flex items-center gap-1 text-sm font-medium text-muted-foreground hover:text-primary">
        <ChevronLeft className="size-4" /> Prestadores e Fornecedores
      </Link>
      <h1 className="mb-6 font-display text-[34px] font-bold leading-none text-primary">Editar prestador</h1>
      <Card>
        <CardContent className="p-6 lg:p-8">
          <ProviderForm record={record} categories={providerCategories(all ?? [])} />
        </CardContent>
      </Card>
    </FadeIn>
  );
}
