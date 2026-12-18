import type { Metadata } from "next";
import { getPackages, getSettings } from "@/lib/queries";
import { mergeSettings } from "@/lib/site-settings";
import { PackageCard } from "@/components/site/package-card";
import { WhatsAppIcon } from "@/components/site/whatsapp-icon";
import { isActiveOffer, todayBR } from "@/lib/vitrines";

export const metadata: Metadata = {
  title: "Ofertas de viagens | Renantur Viagens",
  description: "Promoções e próximas saídas da Renantur Viagens: excursões em grupo, pacotes nacionais, internacionais e cruzeiros.",
};

export default async function OfertasPage() {
  const [rows, settingsRow] = await Promise.all([getPackages(), getSettings()]);
  const settings = mergeSettings(settingsRow);
  const today = todayBR();
  const offers = (rows ?? []).filter((p) => isActiveOffer(p, today));

  return (
    <div className="min-h-screen bg-background">
      <div className="container mx-auto px-5 pb-10 pt-36 xl:px-10">
        <p className="editorial-label mb-3 text-accent">Promoções</p>
        <h1 className="mb-4 font-display text-4xl font-bold leading-tight text-primary md:text-6xl">
          Ofertas de <span className="text-[#00a88c]">viagens</span>
        </h1>
        <p className="max-w-xl text-base leading-relaxed text-foreground/50 md:text-lg">
          Conheça nossas promoções e próximas saídas. Condições por tempo limitado.
        </p>
      </div>

      <div className="container mx-auto px-5 pb-20 xl:px-10">
        {offers.length > 0 ? (
          <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {offers.map((pkg) => (
              <PackageCard key={String(pkg.id)} pkg={pkg} />
            ))}
          </div>
        ) : (
          <div className="rounded-2xl border border-dashed border-primary/15 bg-white px-6 py-14 text-center">
            <p className="font-display text-lg font-bold text-primary">Novas ofertas em breve</p>
            <p className="mx-auto mt-1 max-w-md text-sm text-primary/55">
              No momento não há promoções publicadas. Fale com a gente para saber as condições das próximas saídas.
            </p>
            <a
              href={settings.whatsapp}
              target="_blank"
              rel="noopener noreferrer"
              className="mt-5 inline-flex items-center gap-2 rounded-full bg-[#00a88c] px-6 py-3 text-sm font-semibold text-white transition-colors hover:bg-[#008878]"
            >
              <WhatsAppIcon size={18} /> Falar no WhatsApp
            </a>
          </div>
        )}
      </div>
    </div>
  );
}
