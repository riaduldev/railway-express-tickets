import { BookingCtaSection } from "@/components/booking-cta-section";
import { BookingPromises } from "@/components/booking-promises";
import { FaqSection } from "@/components/faq-section";
import { Hero } from "@/components/hero";
import { KamalapurDepartures } from "@/components/kamalapur-departures";
import { PaymentMethodsSection } from "@/components/payment-methods-section";
import { PopularRoutesSection } from "@/components/popular-routes-section";
import { POPULAR_ROUTES } from "@/lib/routes-data";
import { SITE_CONFIG } from "@/lib/site-config";
import { BOARDING_TIPS, SAMPLE_DEPARTURES } from "@/lib/station-data";

export default function HomePage() {
  return (
    <>
      <Hero content={SITE_CONFIG.hero} searchDefaults={SITE_CONFIG.searchDefaults} />
      <BookingPromises />
      <PopularRoutesSection routes={POPULAR_ROUTES} />
      <KamalapurDepartures departures={SAMPLE_DEPARTURES} tips={BOARDING_TIPS} />
      <PaymentMethodsSection />
      <FaqSection />
      <BookingCtaSection />
    </>
  );
}
