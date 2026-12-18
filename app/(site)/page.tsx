import { Hero } from "@/components/site/home/hero";
import { Categorias } from "@/components/site/home/categorias";
import { ProximasViagens } from "@/components/site/home/proximas-viagens";
import { Embarques } from "@/components/site/home/embarques";
import { Depoimentos } from "@/components/site/home/depoimentos";
import { InstagramRow } from "@/components/site/home/instagram";
import { PageFade } from "@/components/site/page-fade";
import {
  getPackages,
  getTestimonials,
  getGallery,
  getSettings,
  getHeroSlides,
} from "@/lib/queries";
import { mergeSettings } from "@/lib/site-settings";

export default async function HomePage() {
  const [packageRows, testimonialRows, galleryRows, settingsRow, heroRows] = await Promise.all([
    getPackages(),
    getTestimonials(),
    getGallery(),
    getSettings(),
    getHeroSlides(),
  ]);
  const settings = mergeSettings(settingsRow);
  const heroSlides = (heroRows ?? [])
    .map((h) => String((h as Record<string, unknown>).img ?? ""))
    .filter(Boolean);

  const allPackages = (packageRows ?? []) as Record<string, unknown>[];
  // "Destacar na página inicial": se nenhum pacote estiver marcado, mostra todos (comportamento anterior)
  const featured = allPackages.filter((p) => p.featured === true);
  const packages = featured.length > 0 ? featured : allPackages;
  const testimonials = (testimonialRows ?? []).map((t) => ({
    name: String((t as Record<string, unknown>).name ?? ""),
    city: String((t as Record<string, unknown>).city ?? ""),
    stars: Number((t as Record<string, unknown>).stars ?? 5),
    text: String((t as Record<string, unknown>).text ?? ""),
    photo: String((t as Record<string, unknown>).photo ?? ""),
    photos: Array.isArray((t as Record<string, unknown>).photos)
      ? ((t as Record<string, unknown>).photos as unknown[]).map(String)
      : [],
  }));
  const photos = (galleryRows ?? []).map((g) => String((g as Record<string, unknown>).url ?? ""));

  return (
    <PageFade>
      <Hero settings={settings} slides={heroSlides} />
      <Categorias />
      {packages.length > 0 && <ProximasViagens items={packages} />}
      <Embarques />
      <Depoimentos items={testimonials} googleUrl={settings.google_reviews_url} />
      <InstagramRow photos={photos} url={settings.instagram} />
    </PageFade>
  );
}
