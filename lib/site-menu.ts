import { destinationsFor, GROUP_MODALITIES, modalityLabel } from "@/lib/vitrines";

export type MenuLink = { label: string; href: string };
export type MenuItem = MenuLink & {
  /** Rótulo curto no menu do computador (o celular usa o completo). */
  short?: string;
  highlight?: boolean;
  children?: MenuLink[];
};

const MAX_DESTINATIONS = 12;

function destinationLinks(pkgs: Record<string, unknown>[], escopo: string): MenuLink[] {
  const all = destinationsFor(pkgs, escopo);
  const links = all.slice(0, MAX_DESTINATIONS).map((d) => ({
    label: d,
    href: `/pacotes?escopo=${escopo}&destino=${encodeURIComponent(d)}`,
  }));
  return [{ label: "Ver todos", href: `/pacotes?escopo=${escopo}` }, ...links];
}

/** Menu do site (proposta Renantur, dez/2026). Destinos vêm dos pacotes publicados. */
export function buildSiteMenu(pkgs: Record<string, unknown>[], whatsapp: string): MenuItem[] {
  return [
    { label: "Início", href: "/" },
    { label: "Ofertas de viagens", short: "Ofertas", href: "/ofertas", highlight: true },
    { label: "Calendário de viagens", short: "Calendário", href: "/calendario" },
    {
      label: "Excursões Renantur",
      short: "Excursões",
      href: "/pacotes?origem=renantur",
      children: [
        { label: "Todas as excursões", href: "/pacotes?origem=renantur" },
        ...GROUP_MODALITIES.map((m) => ({ label: modalityLabel(m, "menu"), href: `/pacotes?origem=renantur&modalidade=${m}` })),
      ],
    },
    { label: "Pacotes nacionais", short: "Nacionais", href: "/pacotes?escopo=nacional", children: destinationLinks(pkgs, "nacional") },
    { label: "Pacotes internacionais", short: "Internacionais", href: "/pacotes?escopo=internacional", children: destinationLinks(pkgs, "internacional") },
    {
      label: "Cruzeiros marítimos",
      short: "Cruzeiros",
      href: "/pacotes?modalidade=cruzeiro",
      children: [
        { label: "Grupos Renantur", href: "/pacotes?modalidade=cruzeiro&origem=renantur" },
        { label: "Todos os cruzeiros", href: "/pacotes?modalidade=cruzeiro" },
        { label: "Cotar outro cruzeiro", href: whatsapp },
      ],
    },
    { label: "Aluguel de ônibus", short: "Ônibus", href: "/transfer" },
    { label: "Quem somos", href: "/quem-somos" },
    { label: "Contato", href: "/contato" },
  ];
}
