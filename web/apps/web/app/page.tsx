import { BookingPromises } from "@/components/booking-promises";
import { Hero } from "@/components/hero";
import { PopularRoutesSection } from "@/components/popular-routes-section";
import { POPULAR_ROUTES } from "@/lib/routes-data";
import { SITE_CONFIG } from "@/lib/site-config";

export default function HomePage() {
  return (
    <>
      <Hero content={SITE_CONFIG.hero} searchDefaults={SITE_CONFIG.searchDefaults} />
      <BookingPromises />
      <PopularRoutesSection routes={POPULAR_ROUTES} />
    </>
  );
}
