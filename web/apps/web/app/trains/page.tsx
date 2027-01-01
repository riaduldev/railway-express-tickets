import type { Metadata } from "next";
import { PageHeader } from "@/components/page-header";
import { JourneySearchForm } from "@/components/journey-search-form";
import { RouteCard } from "@/components/route-card";
import { SITE_CONFIG } from "@/lib/site-config";
import { POPULAR_ROUTES } from "@/lib/routes-data";

export const metadata: Metadata = {
  title: "Search Trains",
  description: "Search fictional DEMO DATA train schedules, classes and fares on RailLine.",
};

export default function SearchTrainsPage() {
  return (
    <>
      <PageHeader
        eyebrow="Search Trains"
        title="Find your journey"
        description="Choose your stations, date and passengers. Availability and fares shown are fictional DEMO DATA for the simulation."
      />

      <section aria-label="Train search" className="px-4 py-12 sm:px-6 lg:px-8">
        <div className="mx-auto max-w-[1280px]">
          <JourneySearchForm initialValues={SITE_CONFIG.searchDefaults} />
          <p className="mt-4 text-center text-xs text-neutral-500">
            DEMO DATA — schedules, platform numbers and fares are fictional and not official Bangladesh Railway information.
          </p>
        </div>
      </section>

      <section aria-labelledby="popular-routes-heading" className="border-t border-white/10 px-4 py-14 sm:px-6 lg:px-8">
        <div className="mx-auto max-w-[1280px]">
          <h2 id="popular-routes-heading" className="text-2xl font-bold tracking-tight text-white">
            Popular routes
          </h2>
          <div className="mt-8 grid gap-5 sm:grid-cols-2 xl:grid-cols-4">
            {POPULAR_ROUTES.map((route) => (
              <RouteCard key={route.id} route={route} />
            ))}
          </div>
        </div>
      </section>
    </>
  );
}
