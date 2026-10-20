"use client";

import Link from "next/link";
import { useState, useTransition } from "react";
import { ChevronDown, ChevronUp } from "lucide-react";
import { saveProvider } from "@/lib/admin/actions";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";

type Row = Record<string, unknown> | null;
const v = (r: Row, k: string) => (r?.[k] == null ? "" : String(r[k]));

const MAIN = [
  { key: "name", label: "Nome *", hint: "Nome do profissional ou da empresa." },
  { key: "city", label: "Cidade *", hint: "Cidade onde está localizado." },
  { key: "phone", label: "Telefone / WhatsApp *", hint: "Com DDD (e código do país, se for do exterior)." },
  { key: "state", label: "Estado (UF)" },
  { key: "country", label: "País" },
];
const MORE = [
  { key: "contact", label: "Pessoa de contato" },
  { key: "email", label: "E-mail" },
  { key: "website", label: "Site" },
  { key: "doc", label: "CPF / CNPJ" },
  { key: "address", label: "Endereço", wide: true },
];

export function ProviderForm({ record, categories }: { record: Row; categories: string[] }) {
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState("");
  const [more, setMore] = useState(MORE.some((f) => v(record, f.key)));

  const field = (f: { key: string; label: string; hint?: string; wide?: boolean }) => (
    <div key={f.key} className={`space-y-1.5 ${f.wide ? "sm:col-span-2" : ""}`}>
      <Label htmlFor={f.key}>{f.label}</Label>
      <Input id={f.key} name={f.key} defaultValue={v(record, f.key) || (f.key === "country" && !record ? "Brasil" : "")} />
      {f.hint && <p className="text-xs text-muted-foreground">{f.hint}</p>}
    </div>
  );

  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        const data = new FormData(e.currentTarget);
        setError("");
        startTransition(async () => {
          const result = await saveProvider(data);
          if (result?.error) setError(result.error);
        });
      }}
      className="space-y-6"
    >
      {record?.id != null && <input type="hidden" name="id" value={String(record.id)} />}
      <div className="grid gap-5 sm:grid-cols-2">
        <div className="space-y-1.5 sm:col-span-2">
          <Label htmlFor="category">Categoria *</Label>
          <Input id="category" name="category" list="provider-categories" defaultValue={v(record, "category")} placeholder="Escolha ou digite uma nova categoria" />
          <datalist id="provider-categories">
            {categories.map((c) => <option key={c} value={c} />)}
          </datalist>
          <p className="text-xs text-muted-foreground">Selecione uma existente ou digite o nome de uma nova categoria.</p>
        </div>
        {MAIN.map(field)}
        <div className="space-y-1.5 sm:col-span-2">
          <Label htmlFor="services">Serviços oferecidos</Label>
          <Textarea id="services" name="services" rows={3} defaultValue={v(record, "services")} placeholder="O que faz e onde atende." />
        </div>
        <div className="space-y-1.5 sm:col-span-2">
          <Label htmlFor="notes">Observações</Label>
          <Textarea id="notes" name="notes" rows={3} defaultValue={v(record, "notes")} placeholder="Condições do serviço, tipos de quarto negociados, região atendida…" />
        </div>
      </div>

      <Button type="button" variant="outline" onClick={() => setMore(!more)}>
        {more ? <ChevronUp className="size-4" /> : <ChevronDown className="size-4" />}
        {more ? "Ocultar informações adicionais" : "Adicionar mais informações"}
      </Button>
      {/* Campos recolhidos continuam no formulário para não perder o que já foi preenchido. */}
      <div className={`grid gap-5 sm:grid-cols-2 ${more ? "" : "hidden"}`}>{MORE.map(field)}</div>

      {error && <p role="alert" className="rounded-lg bg-destructive/10 p-3 text-sm text-destructive">{error}</p>}
      <div className="flex gap-3 border-t pt-5">
        <Button type="submit" disabled={pending}>{pending ? "Salvando..." : "Salvar"}</Button>
        <Button type="button" variant="outline" asChild>
          <Link href="/admin/prestadores">Cancelar</Link>
        </Button>
      </div>
    </form>
  );
}
