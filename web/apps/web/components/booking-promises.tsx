"use client"

import type { ReactNode } from "react"
import { CheckCircle2 } from "lucide-react"
import { motion, useReducedMotion, type Variants } from "motion/react"

export interface BookingPromiseItem {
  id: string
  title: string
  description: string
  preview: ReactNode
}

interface BookingPromisesProps {
  title?: string
  subtitle?: string
  items?: BookingPromiseItem[]
}

function SeatHoldPreview() {
  return (
    <div
      aria-hidden="true"
      className="inline-flex items-center gap-2.5 rounded-lg bg-white px-3 py-2 text-neutral-900 shadow-lg shadow-black/15"
    >
      <div className="flex items-center gap-1">
        <span className="flex size-6 items-center justify-center rounded bg-neutral-100 text-[10px] font-medium text-neutral-400">
          E1
        </span>
        <span className="flex size-6 items-center justify-center rounded bg-neutral-100 text-[10px] font-medium text-neutral-400">
          E2
        </span>
        <span className="flex size-6 items-center justify-center rounded bg-[#0d6b50] text-[10px] font-semibold text-white">
          E3
        </span>
      </div>
      <div className="border-l border-neutral-200 pl-2.5 leading-tight">
        <p className="font-mono text-[11px] font-semibold text-neutral-900">
          CHA-07
        </p>
        <p className="text-[10px] text-neutral-500">Held for you · 09:42</p>
      </div>
    </div>
  )
}

function PaymentVerifiedPreview() {
  return (
    <div
      aria-hidden="true"
      className="inline-flex items-center gap-2 rounded-lg bg-white px-3 py-2.5 text-neutral-900 shadow-lg shadow-black/15"
    >
      <span className="rounded bg-pink-50 px-1.5 py-0.5 text-[10px] font-bold tracking-tight text-pink-700">
        bKash
      </span>
      <span className="rounded bg-orange-50 px-1.5 py-0.5 text-[10px] font-bold tracking-tight text-orange-700">
        Nagad
      </span>
      <span className="rounded bg-blue-50 px-1.5 py-0.5 text-[10px] font-bold tracking-tight text-blue-800">
        VISA
      </span>
      <span className="inline-flex items-center gap-1 border-l border-neutral-200 pl-2 text-[10px] font-semibold text-[#0d6b50]">
        <CheckCircle2 className="size-3.5" />
        Verified
      </span>
    </div>
  )
}

function PaperlessTicketPreview() {
  return (
    <div
      aria-hidden="true"
      className="inline-flex items-center gap-3 rounded-lg bg-white px-3.5 py-2 text-neutral-900 shadow-lg shadow-black/15"
    >
      <div className="leading-tight">
        <p className="text-[9px] font-semibold tracking-wider text-neutral-400 uppercase">
          PNR
        </p>
        <p className="font-mono text-sm font-bold tracking-wider text-neutral-900">
          K7Q2XM
        </p>
      </div>
      <div className="border-l border-dashed border-neutral-300 pl-3 text-[10px] leading-snug text-neutral-500">
        <p>Valid for SMS</p>
        <p>and in-app</p>
      </div>
    </div>
  )
}

export const DEFAULT_BOOKING_PROMISES: BookingPromiseItem[] = [
  {
    id: "never-overbooked",
    title: "Never overbooked",
    description:
      "Every seat is reserved atomically during checkout, so two passengers can never claim the last one.",
    preview: <SeatHoldPreview />,
  },
  {
    id: "verified-payments",
    title: "Secure payments",
    description:
      "Card and mobile-wallet flows are simulated and verified on our server before issuing any booking.",
    preview: <PaymentVerifiedPreview />,
  },
  {
    id: "paperless-tickets",
    title: "Paperless tickets",
    description:
      "Your PNR e-ticket lives right in your account. Print it anytime or show it on your phone.",
    preview: <PaperlessTicketPreview />,
  },
]

const headerVariants: Variants = {
  hidden: { opacity: 0, y: 20 },
  show: {
    opacity: 1,
    y: 0,
    transition: { duration: 0.6, ease: [0.22, 1, 0.36, 1] },
  },
}

const listVariants: Variants = {
  hidden: {},
  show: {
    transition: { staggerChildren: 0.12, delayChildren: 0.1 },
  },
}

const itemVariants: Variants = {
  hidden: { opacity: 0, y: 22 },
  show: {
    opacity: 1,
    y: 0,
    transition: { duration: 0.55, ease: [0.22, 1, 0.36, 1] },
  },
}

export function BookingPromises({
  title = "Built so the seat you pay for is the seat you get.",
  subtitle = "Three promises behind every booking.",
  items = DEFAULT_BOOKING_PROMISES,
}: BookingPromisesProps) {
  const reduceMotion = useReducedMotion()

  return (
    <section
      aria-labelledby="booking-promises-heading"
      className="bg-[#0b5e43] px-4 py-16 text-white sm:px-6 sm:py-20 lg:px-8 lg:py-24"
    >
      <div className="mx-auto max-w-[1280px]">
        <motion.div
          className="flex flex-col gap-4 md:flex-row md:items-end md:justify-between"
          initial={reduceMotion ? false : "hidden"}
          whileInView="show"
          viewport={{ once: true, amount: "some" }}
          variants={headerVariants}
        >
          <h2
            id="booking-promises-heading"
            className="max-w-xl text-3xl font-semibold tracking-tight text-white sm:text-4xl lg:text-[2.6rem] lg:leading-[1.12]"
          >
            {title}
          </h2>
          <p className="text-sm text-emerald-100/80 md:text-right">{subtitle}</p>
        </motion.div>

        <motion.ul
          className="mt-12 grid grid-cols-1 gap-10 md:mt-14 md:grid-cols-3 md:gap-0"
          initial={reduceMotion ? false : "hidden"}
          whileInView="show"
          viewport={{ once: true, amount: "some" }}
          variants={listVariants}
        >
          {items.map((item, index) => (
            <motion.li
              key={item.id}
              variants={itemVariants}
              className={`group flex flex-col items-start ${
                index > 0
                  ? "border-t border-white/15 pt-8 md:border-t-0 md:border-l md:pt-0 md:pl-8 lg:pl-10"
                  : "md:pr-8 lg:pr-10"
              } ${index === 1 ? "md:pr-8 lg:pr-10" : ""}`}
            >
              <motion.div
                className="mb-6 flex min-h-[48px] items-center"
                whileHover={reduceMotion ? undefined : { y: -3 }}
                transition={{ duration: 0.25, ease: [0.22, 1, 0.36, 1] }}
              >
                {item.preview}
              </motion.div>
              <h3 className="text-lg font-semibold tracking-tight text-white">
                {item.title}
              </h3>
              <p className="mt-2 max-w-sm text-sm leading-relaxed text-emerald-50/75">
                {item.description}
              </p>
            </motion.li>
          ))}
        </motion.ul>
      </div>
    </section>
  )
}
