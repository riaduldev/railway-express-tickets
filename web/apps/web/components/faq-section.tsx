"use client"

import { useState } from "react"
import Link from "next/link"
import { ArrowRight, Minus, Plus } from "lucide-react"
import { AnimatePresence, motion, useReducedMotion, type Variants } from "motion/react"

export interface HomeFaqItem {
  id: string
  question: string
  answer: string
}

export const DEFAULT_HOME_FAQS: HomeFaqItem[] = [
  {
    id: "seat-guaranteed",
    question: "Is my seat guaranteed once I pay?",
    answer:
      "Yes. Seats are held for you during checkout, and we never sell more seats than a coach class has. If payment fails or you cancel before confirmation, the held seats are released automatically.",
  },
  {
    id: "what-is-pnr",
    question: "What is a PNR?",
    answer:
      "A PNR (Passenger Name Record) is your unique booking reference code. It lets you look up your itinerary, coach, seat number, and ticket status right from your account.",
  },
  {
    id: "payment-methods",
    question: "Which payment methods are supported?",
    answer:
      "This DEMO platform simulates mobile banking (bKash, Nagad, Rocket) and card (Visa, Mastercard, AMEX) verification flows on the server. No real card details, PINs, or money are processed.",
  },
  {
    id: "seats-at-once",
    question: "How many seats can I book at once?",
    answer:
      "During checkout you can select multiple seats on the same departure depending on availability shown for that class and route.",
  },
  {
    id: "pick-coach-seat",
    question: "Can I pick my coach and seat number?",
    answer:
      "Yes. The booking flow is designed around coach-by-coach seat selection (for example KA, KHA, GA), so you can choose seats together whenever available.",
  },
  {
    id: "real-time-help",
    question: "How can I get help with a booking?",
    answer:
      "Visit the Help & Support centre for FAQs on holds, simulated payments, cancellations, and contact details for support.",
  },
]

interface FaqSectionProps {
  items?: readonly HomeFaqItem[]
  eyebrow?: string
  title?: string
  description?: string
  linkHref?: string
  linkLabel?: string
}

const EASE = [0.22, 1, 0.36, 1] as const

const fadeUpVariants: Variants = {
  hidden: { opacity: 0, y: 20 },
  show: {
    opacity: 1,
    y: 0,
    transition: { duration: 0.6, ease: EASE },
  },
}

const listVariants: Variants = {
  hidden: {},
  show: {
    transition: { staggerChildren: 0.06, delayChildren: 0.08 },
  },
}

const rowVariants: Variants = {
  hidden: { opacity: 0, y: 12 },
  show: {
    opacity: 1,
    y: 0,
    transition: { duration: 0.45, ease: EASE },
  },
}

export function FaqSection({
  items = DEFAULT_HOME_FAQS,
  eyebrow = "Help Centre",
  title = "Frequently asked questions",
  description = "Can't find an answer? Your booking details and PNR are always in your dashboard.",
  linkHref = "/help",
  linkLabel = "Go to Help & Support",
}: FaqSectionProps) {
  const reduceMotion = useReducedMotion()
  const [openId, setOpenId] = useState<string | null>(items[0]?.id ?? null)

  function toggleItem(id: string) {
    setOpenId((current) => (current === id ? null : id))
  }

  return (
    <section
      aria-labelledby="home-faq-heading"
      className="border-t border-neutral-200/80 bg-white px-4 py-16 text-neutral-950 sm:px-6 sm:py-20 lg:px-8 lg:py-24"
    >
      <div className="mx-auto grid max-w-[1280px] grid-cols-1 gap-10 lg:grid-cols-12 lg:gap-14">
        {/* Left intro */}
        <motion.div
          className="lg:col-span-4"
          initial={reduceMotion ? false : "hidden"}
          whileInView="show"
          viewport={{ once: true, amount: "some" }}
          variants={fadeUpVariants}
        >
          <p className="text-[11px] font-semibold tracking-[0.18em] text-[#0d6b50] uppercase">
            {eyebrow}
          </p>
          <h2
            id="home-faq-heading"
            className="mt-2.5 text-3xl font-semibold tracking-tight text-neutral-950 sm:text-4xl lg:leading-[1.12]"
          >
            {title}
          </h2>
          <p className="mt-4 max-w-xs text-sm leading-relaxed text-neutral-600">
            {description}
          </p>
          <Link
            href={linkHref}
            className="mt-5 inline-flex items-center gap-1.5 text-sm font-semibold text-[#0d6b50] transition-colors hover:text-[#094e3a] focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#0d6b50]"
          >
            <span>{linkLabel}</span>
            <ArrowRight className="size-4" aria-hidden="true" />
          </Link>
        </motion.div>

        {/* Right accordion */}
        <motion.div
          className="divide-y divide-neutral-200 border-b border-neutral-200 lg:col-span-8"
          initial={reduceMotion ? false : "hidden"}
          whileInView="show"
          viewport={{ once: true, amount: "some" }}
          variants={listVariants}
        >
          {items.map((item) => {
            const isOpen = openId === item.id
            const panelId = `faq-panel-${item.id}`
            return (
              <motion.div key={item.id} variants={rowVariants}>
                <button
                  type="button"
                  aria-expanded={isOpen}
                  aria-controls={panelId}
                  onClick={() => toggleItem(item.id)}
                  className="flex w-full items-center justify-between gap-6 py-5 text-left text-sm font-semibold text-neutral-900 transition-colors hover:text-[#0d6b50] focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-[#0d6b50] sm:text-[15px]"
                >
                  <span>{item.question}</span>
                  <span
                    aria-hidden="true"
                    className="flex size-7 shrink-0 items-center justify-center rounded-full text-neutral-500 transition-colors"
                  >
                    {isOpen ? (
                      <Minus className="size-4 text-[#0d6b50]" />
                    ) : (
                      <Plus className="size-4" />
                    )}
                  </span>
                </button>

                <AnimatePresence initial={false}>
                  {isOpen ? (
                    <motion.div
                      id={panelId}
                      role="region"
                      aria-label={item.question}
                      initial={
                        reduceMotion
                          ? false
                          : { opacity: 0, height: 0 }
                      }
                      animate={{ opacity: 1, height: "auto" }}
                      exit={
                        reduceMotion
                          ? undefined
                          : { opacity: 0, height: 0 }
                      }
                      transition={{ duration: 0.28, ease: EASE }}
                      className="overflow-hidden"
                    >
                      <p className="max-w-2xl pb-5 pr-8 text-sm leading-relaxed text-neutral-600">
                        {item.answer}
                      </p>
                    </motion.div>
                  ) : null}
                </AnimatePresence>
              </motion.div>
            )
          })}
        </motion.div>
      </div>
    </section>
  )
}
