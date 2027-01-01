import type { Metadata } from "next";
import { PageHeader } from "@/components/page-header";
import { RouteCard } from "@/components/route-card";
import { POPULAR_ROUTES } from "@/lib/routes-data";

export const metadata: Metadata = {
  title: "Popular Routes",
  description: "Popular fictional DEMO DATA rail routes across Bangladesh on RailLine.",
};

export default function PopularRoutesPage() {
  return (
    <>
      <PageHeader
        eyebrow="Popular Routes"
        title="Routes travellers search most"
        description="A starting point for the simulation. All routes, durations and frequencies below are fictional DEMO DATA, not an official timetable."
      />

      <section aria-label="Popular routes" className="px-4 py-14 sm:px-6 lg:px-8">
        <div className="mx-auto max-w-[1280px]">
          <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-4">
            {POPULAR_ROUTES.map((route) => (
              <RouteCard key={route.id} route={route} />
            ))}
          </div>
        </div>
      </section>
    </>
  );
}
