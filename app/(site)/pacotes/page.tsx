import { Suspense } from "react";
import { getPackages } from "@/lib/queries";
import { PacotesView, type PackageItem } from "@/components/site/pacotes-view";
import { filterPackages, modalityLabel, type PackageFilter } from "@/lib/vitrines";

/** Título da listagem conforme o item do menu que abriu a página. */
function heading(f: PackageFilter): { label: string; title: string; subtitle: string } | null {
  if (f.destino) return { label: f.escopo === "internacional" ? "Pacotes internacionais" : "Pacotes nacionais", title: f.destino, subtitle: "Todas as datas de saída e opções de pacote para este destino." };
  if (f.modalidade === "cruzeiro") return { label: "Cruzeiros marítimos", title: f.origem === "renantur" ? "Grupos Renantur" : "Cruzeiros", subtitle: "Cruzeiros em grupo organizados pela Renantur e outras opções sob consulta." };
  if (f.origem === "renantur") return { label: "Excursões Renantur", title: f.modalidade ? modalityLabel(f.modalidade, "menu") : "Excursões Renantur", subtitle: "Grupos organizados pela Renantur, com acompanhamento do início ao fim." };
  if (f.escopo) return { label: "Vitrine de pacotes", title: f.escopo === "internacional" ? "Pacotes internacionais" : "Pacotes nacionais", subtitle: "Pacotes da Renantur e de operadoras parceiras." };
  return null;
}

export default async function PacotesPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | undefined>>;
}) {
  const sp = await searchParams;
  const filter: PackageFilter = { modalidade: sp.modalidade, escopo: sp.escopo, destino: sp.destino, origem: sp.origem };
  const rows = await getPackages();
  const head = heading(filter);
  // undefined => usa os dados estáticos padrão (Supabase não configurado)
  const items = rows ? (filterPackages(rows, filter) as unknown as PackageItem[]) : undefined;
  return (
    <Suspense fallback={null}>
      <PacotesView items={items} heading={head} />
    </Suspense>
  );
}
