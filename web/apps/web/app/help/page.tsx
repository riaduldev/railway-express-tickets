import type { Metadata } from "next";
import { ChevronDown, CircleHelp } from "lucide-react";
import { PageHeader } from "@/components/page-header";
import { FOOTER_CONFIG } from "@/lib/footer-config";

export const metadata: Metadata = {
  title: "Help",
  description: "Answers about booking, simulated payments, cancellation and accessibility on RailLine.",
};

const FAQS = [
  {
    question: "How long are seats held?",
    answer:
      "Seats are held for the configured hold duration (10 minutes by default). If payment is not completed in time, the hold expires and seats are released automatically. Replaying an expired booking request cannot bring those seats back.",
  },
  {
    question: "Is payment real?",
    answer:
      "No. This MVP uses simulated payments with success, failure and cancellation outcomes only. No card, mobile-wallet credentials or real money are processed.",
  },
  {
    question: "Can I cancel and get a refund?",
    answer:
      "Cancellation is allowed before departure under the configured policy. Cancellation, seat release and refund are tracked as separate states, and repeated cancellation requests are idempotent — seats are never restored twice. Refunds in the simulation are fictional.",
  },
  {
    question: "Why do I see DEMO DATA everywhere?",
    answer:
      "RailLine is a student/demo project using fictional schedules, fares and passenger data. It is not affiliated with Bangladesh Railway, and nothing shown is an official timetable or ticket.",
  },
  {
    question: "Is the site accessible with a keyboard or screen reader?",
    answer:
      "Yes. The interface targets WCAG 2.2 AA: every control is keyboard reachable, form fields have visible labels, status messages are announced, and colour is never the only way information is conveyed.",
  },
] as const;

export default function HelpPage() {
  return (
    <>
      <PageHeader
        eyebrow="Help"
        title="Questions & support"
        description="Quick answers about holds, simulated payment, cancellation and accessibility. This is a DEMO DATA service."
      />

      <section className="px-4 py-14 sm:px-6 lg:px-8">
        <div className="mx-auto grid max-w-[1280px] gap-10 lg:grid-cols-[1.6fr_1fr]">
          <div>
            <h2 className="flex items-center gap-2.5 text-xl font-bold text-white">
              <CircleHelp className="size-5 text-emerald-400" aria-hidden="true" />
              Frequently asked questions
            </h2>

            <div className="mt-6 divide-y divide-white/10 overflow-hidden rounded-lg border border-white/10 bg-white/[0.03]">
              {FAQS.map((faq) => (
                <details key={faq.question} className="group">
                  <summary className="flex cursor-pointer list-none items-center justify-between gap-4 px-5 py-4 text-sm font-semibold text-white transition-colors hover:bg-white/[0.04] focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-emerald-400 sm:text-base">
                    {faq.question}
                    <ChevronDown
                      className="size-5 shrink-0 text-emerald-400 transition-transform group-open:rotate-180"
                      aria-hidden="true"
                    />
                  </summary>
                  <p className="px-5 pb-5 text-sm leading-relaxed text-neutral-400">{faq.answer}</p>
                </details>
              ))}
            </div>
          </div>

          <aside aria-labelledby="support-heading" className="h-fit rounded-lg border border-white/10 bg-white/[0.03] p-6">
            <h2 id="support-heading" className="text-xl font-bold text-white">
              Contact support
            </h2>
            <ul className="mt-6 space-y-6">
              {FOOTER_CONFIG.contacts.map((contact) => {
                const Icon = contact.icon;
                return (
                  <li key={contact.id} className="flex items-start gap-4">
                    <span className="mt-0.5 shrink-0 text-emerald-400">
                      <Icon className="size-6" aria-hidden="true" />
                    </span>
                    <span>
                      {contact.href ? (
                        <a
                          href={contact.href}
                          className="block text-base font-bold text-white hover:text-emerald-300 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-400"
                        >
                          {contact.value}
                        </a>
                      ) : (
                        <span className="block text-base font-bold text-white">{contact.value}</span>
                      )}
                      <span className="mt-0.5 block text-sm text-neutral-500">{contact.detail}</span>
                    </span>
                  </li>
                );
              })}
            </ul>
          </aside>
        </div>
      </section>
    </>
  );
}
