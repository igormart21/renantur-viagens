"use client";

import { useState, useTransition } from "react";
import { MessageCircle, Plus, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { addTripProvider, removeTripProvider } from "@/lib/admin/actions";
import { whatsappHref } from "@/lib/whatsapp";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

type Option = { id: number; name: string; category: string; city: string; phone: string };
type Link = { id: number; service: string; provider: Option };

/** Prestadores que atendem esta saída (o mesmo prestador pode atender várias viagens). */
export function TripProviders({ packageId, links, options }: { packageId: number; links: Link[]; options: Option[] }) {
  const [providerId, setProviderId] = useState("");
  const [service, setService] = useState("");
  const [pending, startTransition] = useTransition();
  const run = (fn: () => Promise<void>, ok: string) =>
    startTransition(async () => {
      try {
        await fn();
        toast.success(ok);
      } catch (e) {
        toast.error(e instanceof Error ? e.message : "Erro");
      }
    });

  return (
    <div className="space-y-3">
      {links.length === 0 && <p className="text-sm text-muted-foreground">Nenhum prestador vinculado a esta viagem.</p>}
      {links.map((l) => (
        <div key={l.id} className="flex flex-wrap items-center gap-2 rounded-xl border p-3 text-sm">
          <div className="min-w-0 flex-1">
            <p className="font-semibold">{l.provider.name} <span className="text-xs font-normal text-muted-foreground">· {l.provider.category} · {l.provider.city}</span></p>
            <p className="text-muted-foreground">{l.service || "Serviço não descrito"}</p>
          </div>
          <Button asChild variant="ghost" size="icon" title="Abrir WhatsApp">
            <a href={whatsappHref(l.provider.phone)} target="_blank" rel="noopener noreferrer"><MessageCircle className="size-4" /></a>
          </Button>
          <Button type="button" variant="ghost" size="icon" title="Remover da viagem" disabled={pending} onClick={() => run(() => removeTripProvider(l.id, packageId), "Removido da viagem")}>
            <Trash2 className="size-4 text-destructive" />
          </Button>
        </div>
      ))}
      <div className="grid gap-2 sm:grid-cols-[1fr_1fr_auto]">
        <select className="h-9 rounded-md border bg-background px-3 text-sm" value={providerId} onChange={(e) => setProviderId(e.target.value)} aria-label="Prestador">
          <option value="">Selecione um prestador…</option>
          {options.map((o) => <option key={o.id} value={o.id}>{o.name} — {o.category} ({o.city})</option>)}
        </select>
        <Input placeholder="Serviço (ex.: guia local nas Cataratas)" value={service} onChange={(e) => setService(e.target.value)} />
        <Button
          type="button"
          disabled={!providerId || pending}
          onClick={() =>
            run(async () => {
              await addTripProvider(packageId, Number(providerId), service.trim());
              setProviderId("");
              setService("");
            }, "Prestador vinculado")
          }
        >
          <Plus className="size-4" /> Adicionar
        </Button>
      </div>
    </div>
  );
}
