import { Suspense } from "react";
import { Navbar } from "@/components/site/home/navbar";
import { Footer } from "@/components/site/home/footer";
import { PreFooterBanner } from "@/components/site/pre-footer-banner";
import { getPackages, getSettings } from "@/lib/queries";
import { buildSiteMenu } from "@/lib/site-menu";
import { mergeSettings } from "@/lib/site-settings";

export default async function SiteLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  const [settingsRow, packages] = await Promise.all([getSettings(), getPackages()]);
  const settings = mergeSettings(settingsRow);
  const menu = buildSiteMenu(packages ?? [], settings.whatsapp);

  return (
    <div className="theme-site relative overflow-x-hidden">
      <Suspense fallback={null}>
        <Navbar settings={settings} menu={menu} />
      </Suspense>
      {children}

      <Suspense fallback={null}>
        <PreFooterBanner whatsapp={settings.whatsapp} />
      </Suspense>

      <Footer settings={settings} />
    </div>
  );
}
