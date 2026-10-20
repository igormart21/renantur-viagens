"use client";

import { useTransition } from "react";
import { toast } from "sonner";
import { setAdmin } from "@/lib/admin/actions";

/** Marca o agente como administrador (vê custos, lucro, comissões e o Financeiro). */
export function AdminToggle({ email, admin, canEdit }: { email: string; admin: boolean; canEdit: boolean }) {
  const [pending, startTransition] = useTransition();
  return (
    <label className="inline-flex items-center gap-2 text-sm">
      <input
        type="checkbox"
        className="size-4"
        checked={admin}
        disabled={!canEdit || pending}
        onChange={(e) =>
          startTransition(async () => {
            try {
              await setAdmin(email, e.target.checked);
              toast.success(e.target.checked ? "Agora é administrador" : "Acesso de administrador removido");
            } catch (err) {
              toast.error(err instanceof Error ? err.message : "Erro");
            }
          })
        }
      />
      Administrador
    </label>
  );
}
