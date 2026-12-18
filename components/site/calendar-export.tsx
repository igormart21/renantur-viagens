"use client";

import { useState } from "react";
import { Download, Printer } from "lucide-react";
import { MONTHS } from "@/lib/vitrines";

type Scope = "ano" | "mes" | "dia";

/** Escolha do período do PDF. "Imprimir" abre o mesmo PDF, então impressão e download têm o mesmo conteúdo. */
export function CalendarExport({ year, month, day }: { year: number; month: number; day: number | null }) {
  const [scope, setScope] = useState<Scope>(day ? "dia" : "mes");
  const pad = (n: number) => String(n).padStart(2, "0");
  const options: { value: Scope; label: string; detail: string; disabled?: boolean }[] = [
    { value: "ano", label: "Ano completo", detail: `Janeiro a dezembro de ${year}` },
    { value: "mes", label: "Mês selecionado", detail: `${MONTHS[month - 1]} de ${year}` },
    { value: "dia", label: "Data específica", detail: day ? `${pad(day)}/${pad(month)}/${year}` : "Escolha um dia destacado acima", disabled: !day },
  ];
  const params = new URLSearchParams({ ano: String(year) });
  if (scope !== "ano") params.set("mes", String(month));
  if (scope === "dia" && day) params.set("dia", String(day));
  const href = `/calendario/pdf?${params.toString()}`;

  return (
    <div>
      <h3 className="mb-3 font-display text-lg font-bold text-primary">Baixar ou imprimir calendário</h3>
      <fieldset className="mb-5 space-y-2">
        <legend className="sr-only">Período do calendário</legend>
        {options.map((o) => (
          <label
            key={o.value}
            className={`flex cursor-pointer flex-wrap items-center gap-x-3 gap-y-0.5 rounded-xl border px-4 py-3 text-sm transition-colors ${
              scope === o.value ? "border-[#00a88c] bg-[#00a88c]/5" : "border-black/10"
            } ${o.disabled ? "cursor-not-allowed opacity-50" : ""}`}
          >
            <input
              type="radio"
              name="periodo"
              value={o.value}
              checked={scope === o.value}
              disabled={o.disabled}
              onChange={() => setScope(o.value)}
              className="size-4 accent-[#00a88c]"
            />
            <span className="w-36 font-semibold text-primary">{o.label}</span>
            <span className="text-primary/55">{o.detail}</span>
          </label>
        ))}
      </fieldset>
      <div className="grid gap-3 sm:grid-cols-2">
        <a
          href={`${href}&download=1`}
          className="flex items-center justify-center gap-2 rounded-xl bg-[#00a88c] px-5 py-3.5 text-sm font-semibold text-white transition-colors hover:bg-[#008878]"
        >
          <Download size={18} /> Baixar em PDF
        </a>
        <a
          href={href}
          target="_blank"
          rel="noopener noreferrer"
          className="flex items-center justify-center gap-2 rounded-xl border border-primary/15 px-5 py-3.5 text-sm font-semibold text-primary transition-colors hover:border-primary/40"
        >
          <Printer size={18} /> Imprimir calendário
        </a>
      </div>
    </div>
  );
}
