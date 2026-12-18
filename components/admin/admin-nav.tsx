"use client";

import Link from "next/link";
import { useSyncExternalStore } from "react";
import { usePathname, useSearchParams } from "next/navigation";
import { LayoutDashboard, FileText, BarChart3, Settings, LogOut, Inbox, Users, UserCog, UsersRound, BedDouble, Plane, Handshake, Contact, Wallet } from "lucide-react";
import { ENTITIES, CONTENT_ENTITY_KEYS } from "@/lib/admin/entities";
import { LucideIcon } from "./lucide-icon";
import { signOut } from "@/lib/admin/actions";
import { cn } from "@/lib/utils";

// Pacotes têm grupo próprio (Renantur / Operadoras).
const contentEntities = CONTENT_ENTITY_KEYS.filter((k) => k !== "pacotes").map(
  (k) => ENTITIES.find((e) => e.key === k)!,
);

// Selo "Novo" das funcionalidades recentes: some quando a pessoa clica no item (fica salvo neste navegador).
const SEEN_KEY = "renantur:novidades-vistas";
const readSeen = () => {
  try {
    return localStorage.getItem(SEEN_KEY) ?? "";
  } catch {
    return "";
  }
};
const subscribeSeen = (cb: () => void) => {
  window.addEventListener("storage", cb);
  window.addEventListener(SEEN_KEY, cb);
  return () => {
    window.removeEventListener("storage", cb);
    window.removeEventListener(SEEN_KEY, cb);
  };
};
function markSeen(id: string) {
  try {
    localStorage.setItem(SEEN_KEY, [...new Set([...readSeen().split(","), id])].filter(Boolean).join(","));
    window.dispatchEvent(new Event(SEEN_KEY));
  } catch {}
}

function NavLink({
  href,
  icon,
  label,
  active,
  badge,
  isNew,
}: {
  href: string;
  icon: React.ReactNode;
  label: string;
  active: boolean;
  badge?: number;
  /** Identificador da novidade; mostra o selo "Novo" até o primeiro clique. */
  isNew?: string;
}) {
  // No servidor considera "visto" para não piscar o selo antes de ler o navegador.
  const seen = useSyncExternalStore(subscribeSeen, readSeen, () => (isNew ? isNew : ""));
  const showNew = Boolean(isNew) && !seen.split(",").includes(isNew!);
  return (
    <Link
      href={href}
      onClick={() => isNew && markSeen(isNew)}
      className={cn(
        "group relative flex items-center gap-3 rounded-lg px-3 py-2 text-[13px] font-medium transition-all",
        active
          ? "bg-white text-primary shadow-sm"
          : "text-white/65 hover:bg-white/10 hover:text-white",
      )}
    >
      {/* indicador laranja no item ativo */}
      {active && (
        <span className="absolute -left-3 top-1/2 h-5 w-1 -translate-y-1/2 rounded-full bg-[#f7941d]" />
      )}
      <span className={cn("transition-colors", active ? "text-primary" : "text-white/55 group-hover:text-white")}>
        {icon}
      </span>
      <span className="truncate">{label}</span>
      {showNew && (
        <span className="ml-auto rounded-full bg-[#f7941d] px-1.5 py-0.5 text-[9px] font-bold uppercase tracking-wide text-white">
          Novo
        </span>
      )}
      {badge != null && badge > 0 && (
        <span className="ml-auto flex h-5 min-w-5 items-center justify-center rounded-full bg-[#f7941d] px-1.5 text-[11px] font-bold text-white">
          {badge}
        </span>
      )}
    </Link>
  );
}

function GroupLabel({ children }: { children: React.ReactNode }) {
  return (
    <p className="px-3 pb-2 pt-5 text-[10px] font-semibold uppercase tracking-[0.18em] text-white/35">
      {children}
    </p>
  );
}

export function AdminNav({ novasCotacoes = 0, admin = false }: { novasCotacoes?: number; admin?: boolean }) {
  const pathname = usePathname();
  const tipo = useSearchParams().get("tipo") ?? "renantur";
  const isActive = (href: string) =>
    href === "/admin" ? pathname === "/admin" : pathname.startsWith(href);

  return (
    <nav className="admin-sidebar flex h-full flex-col overflow-y-auto px-3 pb-4">
      {/* Marca */}
      {/* Logo colorida num cartão branco: no fundo azul ela perde contraste */}
      <div className="pb-2 pt-4">
        <div className="flex justify-center rounded-2xl bg-white px-4 py-3 shadow-lg shadow-black/20">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/assets/renantur-logo.png" alt="Renantur Viagens" className="h-20 w-auto object-contain" />
        </div>
        <p className="mt-2.5 text-center text-[10px] font-semibold uppercase tracking-[0.3em] text-[#f7941d]">
          Painel administrativo
        </p>
      </div>

      <div className="mt-2">
        <NavLink
          href="/admin"
          icon={<LayoutDashboard className="size-[18px]" />}
          label="Dashboard"
          active={isActive("/admin")}
        />
      </div>

      <GroupLabel>Pacotes</GroupLabel>
      <div className="space-y-0.5">
        <NavLink isNew="pacotes-renantur" href="/admin/pacotes?tipo=renantur" icon={<Plane className="size-[18px]" />} label="Pacotes Renantur" active={pathname.startsWith("/admin/pacotes") && tipo !== "operadora"} />
        <NavLink isNew="pacotes-operadoras" href="/admin/pacotes?tipo=operadora" icon={<Handshake className="size-[18px]" />} label="Pacotes de Operadoras" active={pathname.startsWith("/admin/pacotes") && tipo === "operadora"} />
      </div>

      <GroupLabel>Operação</GroupLabel>
      <div className="space-y-0.5">
        <NavLink href="/admin/cotacoes" icon={<Inbox className="size-[18px]" />} label="Cotações" active={isActive("/admin/cotacoes")} badge={novasCotacoes} />
        <NavLink href="/admin/clientes" icon={<Users className="size-[18px]" />} label="Clientes" active={isActive("/admin/clientes")} />
        <NavLink href="/admin/contratos" icon={<FileText className="size-[18px]" />} label="Vendas de pacotes" active={isActive("/admin/contratos")} />
        <NavLink href="/admin/viagens" icon={<BedDouble className="size-[18px]" />} label="Viagens (rooming / embarque)" active={isActive("/admin/viagens")} />
        <NavLink isNew="prestadores" href="/admin/prestadores" icon={<Contact className="size-[18px]" />} label="Prestadores e Fornecedores" active={isActive("/admin/prestadores")} />
        <NavLink isNew="relatorios-aniversariantes" href="/admin/relatorios" icon={<BarChart3 className="size-[18px]" />} label="Relatórios" active={isActive("/admin/relatorios") && !isActive("/admin/relatorios/financeiro")} />
        {admin && (
          <NavLink isNew="financeiro" href="/admin/relatorios/financeiro" icon={<Wallet className="size-[18px]" />} label="Financeiro" active={isActive("/admin/relatorios/financeiro")} />
        )}
        <NavLink href="/admin/configuracoes" icon={<Settings className="size-[18px]" />} label="Configurações" active={isActive("/admin/configuracoes")} />
      </div>

      <GroupLabel>Conteúdo do site</GroupLabel>
      <div className="space-y-0.5">
        {contentEntities.map((e) => (
          <NavLink
            key={e.key}
            href={`/admin/${e.key}`}
            icon={<LucideIcon name={e.icon} className="size-[18px]" />}
            label={e.labelPlural}
            active={isActive(`/admin/${e.key}`)}
          />
        ))}
      </div>

      <GroupLabel>Conta</GroupLabel>
      <div className="space-y-0.5">
        <NavLink href="/admin/perfil" icon={<UserCog className="size-[18px]" />} label="Meu perfil" active={isActive("/admin/perfil")} />
        <NavLink href="/admin/equipe" icon={<UsersRound className="size-[18px]" />} label="Equipe" active={isActive("/admin/equipe")} />
      </div>

      <form
        action={signOut}
        className="mt-auto pt-5"
        onSubmit={(e) => {
          if (!confirm("Deseja sair do painel?")) e.preventDefault();
        }}
      >
        <div className="mb-3 h-px bg-white/10" />
        <button
          type="submit"
          className="flex w-full items-center gap-3 rounded-lg px-3 py-2 text-[13px] font-medium text-white/55 transition-colors hover:bg-white/10 hover:text-white"
        >
          <LogOut className="size-[18px]" />
          Sair
        </button>
      </form>
    </nav>
  );
}
