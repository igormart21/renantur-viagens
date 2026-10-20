import { notFound } from "next/navigation";
import { getEntity } from "@/lib/admin/entities";
import { createClient } from "@/lib/supabase/server";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import { FadeIn } from "@/components/admin/fade-in";
import { DataTable } from "@/components/admin/data-table";

const PACKAGE_KINDS: Record<string, string> = { renantur: "Pacotes Renantur", operadora: "Pacotes de Operadoras" };

export default async function EntityListPage({
  params,
  searchParams,
}: {
  params: Promise<{ entity: string }>;
  searchParams: Promise<{ tipo?: string }>;
}) {
  const { entity: entityKey } = await params;
  const { tipo } = await searchParams;
  const kind = entityKey === "pacotes" && tipo && PACKAGE_KINDS[tipo] ? tipo : null;
  const entity = getEntity(entityKey);
  if (!entity) notFound();

  let rows: Record<string, unknown>[] = [];
  if (isSupabaseConfigured) {
    const supabase = await createClient();
    let query = supabase.from(entity.table).select("*");
    if (kind) query = query.eq("kind", kind);
    const { data } = await query.order(entity.defaultSort, { ascending: true });
    rows = data ?? [];
  }

  const columns = entity.listColumns.map((key) => ({
    key,
    label: entity.fields.find((f) => f.key === key)?.label ?? key,
  }));

  if (!isSupabaseConfigured) {
    return (
      <FadeIn>
        <h1 className="mb-2 text-2xl font-bold">{entity.labelPlural}</h1>
        <p className="text-sm text-muted-foreground">
          Configure o Supabase para gerenciar {entity.labelPlural.toLowerCase()}.
        </p>
      </FadeIn>
    );
  }

  return (
    <FadeIn>
      <DataTable
        entityKey={entity.key}
        label={entity.label}
        labelPlural={kind ? PACKAGE_KINDS[kind] : entity.labelPlural}
        newHref={kind ? `/admin/pacotes/new?tipo=${kind}` : undefined}
        columns={columns}
        rows={rows}
      />
    </FadeIn>
  );
}
