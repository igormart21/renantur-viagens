"use client";

import Link from "next/link";
import { useMemo, useState, useTransition } from "react";
import { Archive, ArchiveRestore, MessageCircle, Pencil, Search } from "lucide-react";
import { toast } from "sonner";
import { setProviderActive } from "@/lib/admin/actions";
import { providerPlace } from "@/lib/providers";
import { whatsappHref } from "@/lib/whatsapp";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

type Provider = Record<string, unknown> & { id: number };
const selectCls = "h-9 rounded-md border bg-background px-3 text-sm";
const norm = (t: unknown) => String(t ?? "").normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase();

export function ProvidersList({ providers, categories }: { providers: Provider[]; categories: string[] }) {
  const [q, setQ] = useState("");
  const [category, setCategory] = useState("");
  const [place, setPlace] = useState("");
  const [status, setStatus] = useState("ativos");
  const [open, setOpen] = useState<number | null>(null);
  const [pending, startTransition] = useTransition();

  const filtered = useMemo(
    () =>
      providers.filter(
        (p) =>
          (status === "ativos" ? p.active : !p.active) &&
          (!category || p.category === category) &&
          (!place || norm(providerPlace(p)).includes(norm(place))) &&
          (!q || norm(`${p.name} ${p.services} ${p.category}`).includes(norm(q))),
      ),
    [providers, q, category, place, status],
  );

  return (
    <div className="space-y-4">
      <div className="grid gap-2 md:grid-cols-[1fr_200px_200px_140px]">
        <div className="relative">
          <Search className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
          <Input className="pl-9" placeholder="Buscar por nome ou serviço" value={q} onChange={(e) => setQ(e.target.value)} />
        </div>
        <select className={selectCls} value={category} onChange={(e) => setCategory(e.target.value)} aria-label="Categoria">
          <option value="">Todas as categorias</option>
          {categories.map((c) => <option key={c}>{c}</option>)}
        </select>
        <Input placeholder="Cidade, UF ou país" value={place} onChange={(e) => setPlace(e.target.value)} />
        <select className={selectCls} value={status} onChange={(e) => setStatus(e.target.value)} aria-label="Situação">
          <option value="ativos">Ativos</option>
          <option value="inativos">Inativos</option>
        </select>
      </div>
      <p className="text-sm text-muted-foreground">{filtered.length} prestador(es)</p>

      <div className="overflow-hidden rounded-2xl border bg-background shadow-sm">
        {filtered.length === 0 && <p className="p-6 text-sm text-muted-foreground">Nenhum prestador encontrado.</p>}
        {filtered.map((p) => (
          <div key={p.id} className="border-b last:border-b-0">
            <div className="flex flex-wrap items-center gap-3 p-3">
              <button type="button" className="min-w-0 flex-1 text-left" onClick={() => setOpen(open === p.id ? null : p.id)}>
                <p className="font-semibold text-primary">{String(p.name)}</p>
                <p className="text-xs text-muted-foreground">
                  <span className="mr-2 rounded-full bg-primary/10 px-2 py-0.5 font-medium text-primary">{String(p.category)}</span>
                  {providerPlace(p)} · {String(p.phone)}
                </p>
              </button>
              <div className="flex gap-1">
                <Button asChild variant="ghost" size="icon" title="Abrir WhatsApp">
                  <a href={whatsappHref(String(p.phone))} target="_blank" rel="noopener noreferrer"><MessageCircle className="size-4" /></a>
                </Button>
                <Button asChild variant="ghost" size="icon" title="Editar">
                  <Link href={`/admin/prestadores/${p.id}`}><Pencil className="size-4" /></Link>
                </Button>
                <Button
                  type="button"
                  variant="ghost"
                  size="icon"
                  disabled={pending}
                  title={p.active ? "Inativar" : "Reativar"}
                  onClick={() =>
                    startTransition(async () => {
                      try {
                        await setProviderActive(p.id, !p.active);
                        toast.success(p.active ? "Prestador inativado" : "Prestador reativado");
                      } catch (e) {
                        toast.error(e instanceof Error ? e.message : "Erro");
                      }
                    })
                  }
                >
                  {p.active ? <Archive className="size-4" /> : <ArchiveRestore className="size-4" />}
                </Button>
              </div>
            </div>
            {open === p.id && (
              <dl className="grid gap-x-6 gap-y-2 bg-muted/30 px-4 py-3 text-sm sm:grid-cols-2">
                {[
                  ["Serviços", p.services],
                  ["Observações", p.notes],
                  ["Contato", p.contact],
                  ["E-mail", p.email],
                  ["Site", p.website],
                  ["CPF/CNPJ", p.doc],
                  ["Endereço", p.address],
                ]
                  .filter(([, value]) => value)
                  .map(([label, value]) => (
                    <div key={String(label)}>
                      <dt className="text-xs text-muted-foreground">{String(label)}</dt>
                      <dd className="whitespace-pre-line">{String(value)}</dd>
                    </div>
                  ))}
              </dl>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}
