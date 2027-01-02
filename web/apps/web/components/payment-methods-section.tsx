"use client"

import { ShieldCheck } from "lucide-react"
import { motion, useReducedMotion, type Variants } from "motion/react"

const EASE = [0.22, 1, 0.36, 1] as const

const fadeUpVariants: Variants = {
  hidden: { opacity: 0, y: 20 },
  show: {
    opacity: 1,
    y: 0,
    transition: { duration: 0.6, ease: EASE },
  },
}

const gridVariants: Variants = {
  hidden: {},
  show: {
    transition: { staggerChildren: 0.08, delayChildren: 0.1 },
  },
}

const cellVariants: Variants = {
  hidden: { opacity: 0, y: 14 },
  show: {
    opacity: 1,
    y: 0,
    transition: { duration: 0.45, ease: EASE },
  },
}

interface PaymentBadge {
  id: string
  name: string
  render: React.ReactNode
}

const MOBILE_WALLETS: PaymentBadge[] = [
  {
    id: "bkash",
    name: "bKash",
    render: (
      <span className="text-base font-extrabold tracking-tight text-[#d12053]">
        bKash
      </span>
    ),
  },
  {
    id: "nagad",
    name: "Nagad",
    render: (
      <span className="text-base font-extrabold tracking-tight text-[#ec5800]">
        Nagad
      </span>
    ),
  },
  {
    id: "rocket",
    name: "Rocket",
    render: (
      <span className="text-base font-extrabold tracking-tight text-[#8b2b90]">
        Rocket
      </span>
    ),
  },
]

const CARD_NETWORKS: PaymentBadge[] = [
  {
    id: "visa",
    name: "Visa",
    render: (
      <span className="font-sans text-base font-black tracking-wider text-[#1a1f71] italic">
        VISA
      </span>
    ),
  },
  {
    id: "mastercard",
    name: "Mastercard",
    render: (
      <span className="inline-flex items-center" aria-label="Mastercard">
        <span className="size-5 rounded-full bg-[#eb001b]" />
        <span className="-ml-2 size-5 rounded-full bg-[#f79e1b]/90" />
      </span>
    ),
  },
  {
    id: "amex",
    name: "American Express",
    render: (
      <span className="rounded bg-[#016fd0] px-2 py-1 text-[11px] font-bold tracking-wider text-white">
        AMEX
      </span>
    ),
  },
]

export function PaymentMethodsSection() {
  const reduceMotion = useReducedMotion()

  return (
    <section
      aria-labelledby="payment-methods-heading"
      className="border-t border-neutral-200/80 bg-[#f7f8f7] px-4 py-16 text-neutral-950 sm:px-6 sm:py-20 lg:px-8 lg:py-24"
    >
      <div className="mx-auto grid max-w-[1280px] grid-cols-1 gap-10 lg:grid-cols-12 lg:items-center lg:gap-12">
        {/* Left copy */}
        <motion.div
          className="lg:col-span-5"
          initial={reduceMotion ? false : "hidden"}
          whileInView="show"
          viewport={{ once: true, amount: "some" }}
          variants={fadeUpVariants}
        >
          <h2
            id="payment-methods-heading"
            className="text-3xl font-semibold tracking-tight text-neutral-950 sm:text-4xl lg:text-[2.4rem] lg:leading-[1.12]"
          >
            Pay the way you already pay.
          </h2>
          <p className="mt-4 max-w-md text-sm leading-relaxed text-neutral-600">
            In this demo platform, card and mobile-wallet payments are simulated
            and verified on our server before a booking is confirmed. No real
            card details or PINs are ever collected.
          </p>
          <p className="mt-5 inline-flex items-center gap-1.5 text-xs font-semibold text-[#0d6b50]">
            <ShieldCheck className="size-4" aria-hidden="true" />
            <span>Simulated server-side verification</span>
          </p>
        </motion.div>

        {/* Right matrix */}
        <motion.div
          className="lg:col-span-7"
          initial={reduceMotion ? false : "hidden"}
          whileInView="show"
          viewport={{ once: true, amount: "some" }}
          variants={gridVariants}
        >
          <div className="overflow-hidden rounded-xl border border-neutral-200 bg-white">
            {/* Row 1: Mobile banking */}
            <div className="grid grid-cols-1 sm:grid-cols-4">
              <div className="flex flex-col justify-center border-b border-neutral-200 p-5 sm:border-r">
                <p className="text-xs font-semibold text-neutral-900">
                  Mobile banking
                </p>
                <p className="mt-0.5 text-[11px] text-neutral-500">
                  Pay from your wallet
                </p>
              </div>
              {MOBILE_WALLETS.map((item, index) => (
                <motion.div
                  key={item.id}
                  variants={cellVariants}
                  whileHover={reduceMotion ? undefined : { y: -2 }}
                  className={`flex min-h-[76px] items-center justify-center border-b border-neutral-200 p-5 transition-colors hover:bg-neutral-50 ${
                    index < MOBILE_WALLETS.length - 1 ? "sm:border-r" : ""
                  }`}
                >
                  {item.render}
                </motion.div>
              ))}
            </div>

            {/* Row 2: Cards */}
            <div className="grid grid-cols-1 sm:grid-cols-4">
              <div className="flex flex-col justify-center border-b border-neutral-200 p-5 sm:border-r sm:border-b-0">
                <p className="text-xs font-semibold text-neutral-900">Cards</p>
                <p className="mt-0.5 text-[11px] text-neutral-500">
                  Visa, Mastercard, Amex
                </p>
              </div>
              {CARD_NETWORKS.map((item, index) => (
                <motion.div
                  key={item.id}
                  variants={cellVariants}
                  whileHover={reduceMotion ? undefined : { y: -2 }}
                  className={`flex min-h-[76px] items-center justify-center border-b border-neutral-200 p-5 transition-colors last:border-b-0 hover:bg-neutral-50 sm:border-b-0 ${
                    index < CARD_NETWORKS.length - 1 ? "sm:border-r" : ""
                  }`}
                >
                  {item.render}
                </motion.div>
              ))}
            </div>
          </div>

          <p className="mt-3 text-[11px] text-neutral-500">
            <span className="font-semibold text-neutral-700">Net banking</span>{" "}
            — Planned for full checkout alongside simulated cards and mobile
            wallets.
          </p>
        </motion.div>
      </div>
    </section>
  )
}
