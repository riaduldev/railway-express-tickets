import { DemoDataBanner } from "@/components/demo-data-banner";
import { Hero } from "@/components/hero";
import { SiteFooter } from "@/components/site-footer";
import { SiteHeader } from "@/components/site-header";
import { SITE_CONFIG } from "@/lib/site-config";

export default function HomePage() {
  return (
    <div className="min-h-svh bg-[#0b0b0b]">
      <DemoDataBanner message={SITE_CONFIG.demoNotice} />
      <SiteHeader
        brand={SITE_CONFIG.brand}
        links={SITE_CONFIG.navLinks}
        actions={SITE_CONFIG.actions}
      />
      <main id="main-content">
        <Hero content={SITE_CONFIG.hero} searchDefaults={SITE_CONFIG.searchDefaults} />
      </main>
      <SiteFooter />
    </div>
  );
}
