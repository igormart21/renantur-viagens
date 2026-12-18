import { PackagePrice } from "./package-price";
import { Clock, Bus } from "lucide-react";
import { Link } from "@/components/site/router-shim";
import { seatsLeft } from "@/lib/seats";
import { isActiveOffer, modalityLabel, modalityOf } from "@/lib/vitrines";

type Pkg = Record<string, unknown>;

function s(v: unknown) {
  return v == null ? "" : String(v);
}

// cor do selo promocional conforme a tag
function tagStyle(tag: string): string {
  const t = tag.toLowerCase();
  if (/(última|ultima|vaga)/.test(t)) return "bg-red-500";
  if (/(lançamento|lancamento|novo)/.test(t)) return "bg-[#00a88c]";
  if (/(procurado|vendido|destaque|oferta)/.test(t)) return "bg-accent";
  return "bg-accent";
}

export function slugify(pkg: Pkg) {
  if (pkg.slug) return s(pkg.slug);
  return s(pkg.name).toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "");
}

/**
 * Card de pacote padrão do site (home e /pacotes). Altura fixa por conteúdo:
 * título sempre em 2 linhas e preço com altura reservada, para todos os cards
 * ficarem do mesmo tamanho e o botão sempre alinhado.
 */
export function PackageCard({ pkg }: { pkg: Pkg }) {
  const left = seatsLeft(pkg);
  const lastSeats = left === 0 ? "Esgotado · lista de espera" : left !== null && left <= 10 ? `Últimas ${left} ${left === 1 ? "vaga" : "vagas"}!` : pkg.last_seats === true ? "Últimas vagas!" : "";
  const tag = s(pkg.tag) || (isActiveOffer(pkg) ? "Oferta" : "");
  return (
    <Link
      to={`/pacotes/${slugify(pkg)}`}
      className="group flex h-full flex-col overflow-hidden rounded-2xl border border-black/5 bg-white shadow-sm transition-all hover:-translate-y-1 hover:shadow-xl"
    >
      {/* imagem */}
      <div className="relative h-52 overflow-hidden sm:h-48">
        {s(pkg.img) && (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={s(pkg.img)} alt={s(pkg.name)} className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-110" />
        )}
        <span className="absolute left-3 top-3 rounded-md bg-primary/90 px-2.5 py-1 text-[11px] font-bold uppercase tracking-wide text-white">
          {modalityLabel(modalityOf(pkg), "short") || "Pacote"}
        </span>
        {tag && (
          <span className={`absolute right-3 top-3 max-w-[60%] truncate rounded-md px-2.5 py-1 text-[11px] font-bold uppercase tracking-wide text-white ${tagStyle(tag)}`}>
            {tag}
          </span>
        )}
        {lastSeats && (
          <span className={`absolute bottom-3 left-3 rounded-md px-2.5 py-1 text-[11px] font-bold text-white ${left === 0 ? "bg-primary/80" : "bg-red-500"}`}>
            {lastSeats}
          </span>
        )}
      </div>

      {/* conteúdo */}
      <div className="flex flex-1 flex-col p-5">
        <h3 className="line-clamp-2 min-h-[3.5rem] font-display text-lg font-bold leading-7 text-primary" title={s(pkg.name)}>
          {s(pkg.name)}
        </h3>
        <p className="mt-0.5 line-clamp-1 text-sm text-[#6b7280]">{s(pkg.location)}</p>

        <div className="mt-3 flex min-w-0 items-center gap-4 text-xs text-[#6b7280]">
          {s(pkg.duration) && (
            <span className="flex shrink-0 items-center gap-1"><Clock size={13} className="text-primary/50" />{s(pkg.duration)}</span>
          )}
          {s(pkg.type) && (
            <span className="flex min-w-0 items-center gap-1" title={s(pkg.type)}><Bus size={13} className="shrink-0 text-primary/50" /><span className="truncate">{s(pkg.type)}</span></span>
          )}
        </div>

        <div className="mb-4 mt-4 min-h-[5.75rem] border-t border-black/5 pt-3">
          <PackagePrice pkg={pkg} />
        </div>

        <span className="mt-auto flex w-full items-center justify-center gap-1.5 rounded-lg bg-accent py-2.5 text-sm font-semibold text-white transition-colors group-hover:bg-accent/90" style={{ fontFamily: "var(--font-display)" }}>
          Ver detalhes
        </span>
      </div>
    </Link>
  );
}
