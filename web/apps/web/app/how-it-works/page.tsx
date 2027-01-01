import type { Metadata } from "next";
import { Armchair, CreditCard, Search, Ticket } from "lucide-react";
import { PageHeader } from "@/components/page-header";

export const metadata: Metadata = {
  title: "How it Works",
  description: "How searching, booking, simulated payment and e-tickets work on RailLine.",
};

const STEPS = [
  {
    icon: Search,
    title: "Search your journey",
    description:
      "Pick Dhaka, Chattogram or another DEMO DATA route, choose a date and the number of passengers, then search available classes and fares.",
  },
  {
    icon: Armchair,
    title: "Choose seats & passengers",
    description:
      "Review coach and class availability, add passenger details, and hold seats for the configured time while you complete the booking.",
  },
  {
    icon: CreditCard,
    title: "Pay in simulation",
    description:
      "This MVP uses simulated payments only — success, failure and cancellation outcomes. No real card, mobile wallet or money is involved.",
  },
  {
    icon: Ticket,
    title: "Get your e-ticket",
    description:
      "After a successful simulated payment, a unique PNR and printable e-ticket are generated. Cancellation and refunds are tracked separately.",
  },
] as const;

export default function HowItWorksPage() {
  return (
    <>
      <PageHeader
        eyebrow="How it Works"
        title="From search to e-ticket in four steps"
        description="The booking flow mirrors the approved design: timed seat holds, idempotent requests, simulated payment and a printable ticket."
      />

      <section aria-label="Booking steps" className="px-4 py-14 sm:px-6 lg:px-8">
        <ol className="mx-auto grid max-w-[1280px] gap-5 sm:grid-cols-2 xl:grid-cols-4">
          {STEPS.map((step, index) => {
            const Icon = step.icon;
            return (
              <li
                key={step.title}
                className="flex h-full flex-col rounded-lg border border-white/10 bg-white/[0.03] p-6"
              >
                <div className="flex items-center justify-between">
                  <span className="flex size-11 items-center justify-center rounded-md bg-emerald-500/10 text-emerald-400 ring-1 ring-emerald-400/20">
                    <Icon className="size-5" aria-hidden="true" />
                  </span>
                  <span className="font-mono text-sm text-neutral-600" aria-hidden="true">
                    0{index + 1}
                  </span>
                </div>
                <h2 className="mt-5 text-lg font-bold text-white">{step.title}</h2>
                <p className="mt-2 text-sm leading-relaxed text-neutral-400">{step.description}</p>
              </li>
            );
          })}
        </ol>

        <div className="mx-auto mt-10 max-w-[1280px] rounded-lg border border-emerald-400/20 bg-emerald-500/[0.06] p-5 text-sm leading-relaxed text-emerald-100/90">
          RailLine is a DEMO DATA simulation. Schedules, fares, seat availability, payments and refunds are
          fictional and must not be used as an official Bangladesh Railway service.
        </div>
      </section>
    </>
  );
}
