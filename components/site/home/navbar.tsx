"use client";

import { useState, useEffect, useRef } from "react";
import { ChevronDown, Menu, X } from "lucide-react";
import { useSearchParams } from "next/navigation";
import { Link, useLocation } from "@/components/site/router-shim";
import { WhatsAppIcon } from "@/components/site/whatsapp-icon";
import { DEFAULT_SETTINGS, type SiteSettings } from "@/lib/site-settings";
import type { MenuItem, MenuLink } from "@/lib/site-menu";

const font = { fontFamily: "var(--font-display)" };
const isExternal = (href: string) => /^https?:/.test(href);

function MenuAnchor({ link, className, onClick }: { link: MenuLink; className: string; onClick?: () => void }) {
  if (isExternal(link.href)) {
    return (
      <a href={link.href} target="_blank" rel="noopener noreferrer" className={className} onClick={onClick} style={font}>
        {link.label}
      </a>
    );
  }
  return (
    <Link to={link.href} className={className} onClick={onClick} style={font}>
      {link.label}
    </Link>
  );
}

export const Navbar = ({ settings = DEFAULT_SETTINGS, menu }: { settings?: SiteSettings; menu: MenuItem[] }) => {
  const [scrolled, setScrolled] = useState(false);
  const [open, setOpen] = useState(false); // menu do celular
  const [dropdown, setDropdown] = useState<string | null>(null); // submenu aberto (computador)
  const [expanded, setExpanded] = useState<string | null>(null); // submenu aberto (celular)
  const navRef = useRef<HTMLElement>(null);
  const { pathname } = useLocation();
  const searchParams = useSearchParams();

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 40);
    window.addEventListener("scroll", onScroll);
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  // Fecha o submenu ao clicar fora ou apertar Esc
  useEffect(() => {
    if (!dropdown) return;
    const onDown = (e: MouseEvent) => {
      if (!navRef.current?.contains(e.target as Node)) setDropdown(null);
    };
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setDropdown(null);
    document.addEventListener("mousedown", onDown);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onDown);
      document.removeEventListener("keydown", onKey);
    };
  }, [dropdown]);

  /** Link ativo: mesmo caminho e mesmos parâmetros da URL. */
  const isActive = (href: string) => {
    if (isExternal(href)) return false;
    const [hrefPath, hrefQuery = ""] = href.split("?");
    if (hrefPath === "/") return pathname === "/";
    if (pathname !== hrefPath) return false;
    const want = new URLSearchParams(hrefQuery);
    const keys = ["origem", "modalidade", "escopo", "destino", "categoria"];
    return keys.every((k) => (want.get(k) ?? "") === (searchParams.get(k) ?? ""));
  };
  const itemActive = (item: MenuItem) => isActive(item.href) || !!item.children?.some((c) => isActive(c.href));

  return (
    <header
      style={{ paddingTop: scrolled ? 4 : 7, paddingBottom: scrolled ? 4 : 7 }}
      className={`fixed inset-x-0 top-0 z-50 bg-white transition-all duration-300 ${scrolled ? "shadow-md" : "shadow-sm"}`}
    >
      <div className="container mx-auto flex items-center justify-between gap-3 px-5 xl:px-10">
        {/* Logo (fundo transparente sobre navbar branco) */}
        <Link to="/" className="flex shrink-0 items-center">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src="/assets/renantur-logo.png"
            alt="Renantur Viagens"
            style={{ height: scrolled ? 52 : 62 }}
            className="w-auto object-contain transition-all"
            draggable={false}
          />
        </Link>

        {/* Menu do computador */}
        <nav ref={navRef} className="hidden items-center xl:flex" aria-label="Menu principal">
          {menu.map((item) => {
            const active = itemActive(item);
            const base = `flex items-center gap-1 whitespace-nowrap rounded-lg px-2 py-2 text-[14px] font-medium transition-colors 2xl:px-3 2xl:text-[15px] ${
              active ? "text-accent" : item.highlight ? "text-accent hover:bg-accent/10" : "text-[#3d4a5d] hover:bg-primary/5 hover:text-primary"
            }`;
            if (!item.children) {
              return (
                <Link key={item.label} to={item.href} className={base} style={font}>
                  {item.short ?? item.label}
                </Link>
              );
            }
            const isOpen = dropdown === item.label;
            return (
              <div
                key={item.label}
                className="relative"
                onMouseEnter={() => setDropdown(item.label)}
                onMouseLeave={() => setDropdown((d) => (d === item.label ? null : d))}
              >
                <button
                  type="button"
                  className={base}
                  style={font}
                  aria-expanded={isOpen}
                  aria-haspopup="true"
                  onClick={() => setDropdown(isOpen ? null : item.label)}
                >
                  {item.short ?? item.label}
                  <ChevronDown size={14} className={`transition-transform ${isOpen ? "rotate-180" : ""}`} />
                </button>
                {isOpen && (
                  <div className="absolute left-0 top-full z-50 pt-2">
                    <div className="max-h-[70vh] min-w-60 overflow-y-auto rounded-2xl border border-black/5 bg-white p-2 shadow-xl shadow-primary/10">
                      {item.children.map((c) => (
                        <MenuAnchor
                          key={c.href + c.label}
                          link={c}
                          onClick={() => setDropdown(null)}
                          className={`block rounded-xl px-3 py-2.5 text-sm transition-colors ${
                            isActive(c.href) ? "bg-accent/10 font-semibold text-accent" : "text-[#3d4a5d] hover:bg-primary/5 hover:text-primary"
                          }`}
                        />
                      ))}
                    </div>
                  </div>
                )}
              </div>
            );
          })}
        </nav>

        <div className="flex items-center gap-2">
          <a
            href={settings.whatsapp}
            target="_blank"
            rel="noopener noreferrer"
            aria-label="Fale no WhatsApp"
            className="hidden items-center gap-2.5 rounded-full bg-[#00a88c] py-1.5 pl-1.5 pr-1.5 text-sm font-semibold text-white shadow-md transition-all hover:bg-[#008878] hover:shadow-lg sm:inline-flex sm:pr-5 xl:pr-1.5 2xl:pr-5"
            style={font}
          >
            <span className="flex size-8 items-center justify-center rounded-full bg-white">
              <WhatsAppIcon size={18} className="text-[#00a88c]" />
            </span>
            <span className="xl:hidden 2xl:inline">Fale no WhatsApp</span>
          </a>
          <button
            className="flex size-10 items-center justify-center rounded-lg text-primary xl:hidden"
            onClick={() => setOpen((v) => !v)}
            aria-label={open ? "Fechar menu" : "Abrir menu"}
            aria-expanded={open}
          >
            {open ? <X size={24} /> : <Menu size={24} />}
          </button>
        </div>
      </div>

      {/* Menu do celular: submenus fechados por padrão */}
      {open && (
        <nav className="max-h-[calc(100vh-80px)] overflow-y-auto border-t border-black/5 bg-white px-5 py-3 xl:hidden" aria-label="Menu principal">
          {menu.map((item) => {
            const active = itemActive(item);
            const cls = `flex w-full items-center justify-between rounded-lg px-3 py-3 text-left text-base font-semibold ${
              item.highlight ? "bg-accent/10 text-accent" : active ? "text-accent" : "text-primary hover:bg-primary/5"
            }`;
            if (!item.children) {
              return (
                <Link key={item.label} to={item.href} onClick={() => setOpen(false)} className={cls} style={font}>
                  {item.label}
                </Link>
              );
            }
            const isOpen = expanded === item.label;
            return (
              <div key={item.label}>
                <button type="button" className={cls} style={font} aria-expanded={isOpen} onClick={() => setExpanded(isOpen ? null : item.label)}>
                  {item.label}
                  <ChevronDown size={18} className={`shrink-0 text-primary/50 transition-transform ${isOpen ? "rotate-180" : ""}`} />
                </button>
                {isOpen && (
                  <div className="mb-1 ml-3 border-l border-black/5 pl-3">
                    {item.children.map((c) => (
                      <MenuAnchor
                        key={c.href + c.label}
                        link={c}
                        onClick={() => setOpen(false)}
                        className={`block rounded-lg px-3 py-2.5 text-[15px] ${isActive(c.href) ? "font-semibold text-accent" : "text-[#3d4a5d] hover:bg-primary/5"}`}
                      />
                    ))}
                  </div>
                )}
              </div>
            );
          })}
          <a
            href={settings.whatsapp}
            target="_blank"
            rel="noopener noreferrer"
            className="mt-3 flex items-center justify-center gap-2 rounded-full bg-[#00a88c] px-5 py-3 text-sm font-semibold text-white"
          >
            <WhatsAppIcon size={18} /> Fale no WhatsApp
          </a>
        </nav>
      )}
    </header>
  );
};
