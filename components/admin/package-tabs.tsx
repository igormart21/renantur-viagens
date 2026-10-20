import Link from "next/link";

const TABS = {
  renantur: [
    ["info", "Informações do pacote"],
    ["custos", "Custos da viagem"],
    ["preco", "Preço e pagamento"],
    ["resultado", "Resultado da saída"],
  ],
  operadora: [
    ["info", "Informações do pacote"],
    ["operadora", "Operadora e comissão"],
    ["preco", "Preço e pagamento"],
    ["ganhos", "Vendas e ganhos"],
  ],
} as const;

/** Abas do pacote. As financeiras só aparecem para administradores. */
export function PackageTabs({ id, kind, active, admin }: { id: string | number; kind: string; active: string; admin: boolean }) {
  if (!admin) return null;
  const tabs = TABS[kind === "operadora" ? "operadora" : "renantur"];
  return (
    <nav className="mb-5 flex flex-wrap gap-2">
      {tabs.map(([key, label]) => {
        // Na operadora, "Preço e pagamento" é a seção de valores do cadastro (Informações).
        const href = key === "info" || (kind === "operadora" && key === "preco") ? `/admin/pacotes/${id}/edit` : `/admin/pacotes/${id}/financeiro?aba=${key}`;
        return (
          <Link
            key={key}
            href={href}
            className={`rounded-full px-4 py-2 text-sm font-medium ${active === key ? "bg-primary text-primary-foreground" : "bg-muted text-muted-foreground hover:text-foreground"}`}
          >
            {label}
          </Link>
        );
      })}
    </nav>
  );
}
