import { Hero } from "@/components/hero";
import { SITE_CONFIG } from "@/lib/site-config";

export default function HomePage() {
  return <Hero content={SITE_CONFIG.hero} searchDefaults={SITE_CONFIG.searchDefaults} />;
}
