"use client"

import Image from "next/image"
import Link from "next/link"
import { ArrowRight } from "lucide-react"
import { motion, useReducedMotion, type Variants } from "motion/react"

interface BookingCtaSectionProps {
  eyebrow?: string
  title?: string
  description?: string
  primaryHref?: string
  primaryLabel?: string
  secondaryHref?: string
  secondaryLabel?: string
  priceLabel?: string
  priceDetail?: string
  image?: string
  imageAlt?: string
}

const EASE = [0.22, 1, 0.36, 1] as const

const cardVariants: Variants = {
  hidden: { opacity: 0, y: 24 },
  show: {
    opacity: 1,
    y: 0,
    transition: { duration: 0.65, ease: EASE },
  },
}

const imageVariants: Variants = {
  hidden: { opacity: 0, scale: 1.03 },
  show: {
    opacity: 1,
    scale: 1,
    transition: { duration: 0.75, ease: EASE },
  },
}

export function BookingCtaSection({
  eyebrow = "Book your next trip",
  title = "Skip the queue at the counter.",
  description = "Browse intercity departures, explore coach classes, and get a simulated PNR e-ticket in minutes.",
  primaryHref = "/trains",
  primaryLabel = "Search trains",
  secondaryHref = "/routes",
  secondaryLabel = "Popular routes",
  priceLabel = "From ৳695",
  priceDetail = "Shovon Chair, Dhaka → Chattogram (DEMO)",
  image = "/images/cta-train.jpg",
  imageAlt = "Intercity diesel locomotive pulling passenger coaches along sunlit railway tracks",
}: BookingCtaSectionProps) {
  const reduceMotion = useReducedMotion()

  return (
    <section
      aria-labelledby="booking-cta-heading"
      className="bg-white px-4 pb-20 pt-6 text-neutral-950 sm:px-6 sm:pb-24 lg:px-8 lg:pb-28 lg:pt-8"
    >
      <div className="relative mx-auto max-w-[1280px]">
        <div className="grid grid-cols-1 items-center gap-6 lg:grid-cols-12 lg:gap-0">
          {/* Elevated overlapping CTA card */}
          <motion.div
            initial={reduceMotion ? false : "hidden"}
            whileInView="show"
            viewport={{ once: true, amount: "some" }}
            variants={cardVariants}
            className="relative z-10 rounded-2xl border border-neutral-200/80 bg-white p-7 shadow-xl shadow-neutral-900/[0.08] sm:p-9 lg:col-span-5 lg:-mr-16 lg:p-11"
          >
            <p className="text-[11px] font-semibold tracking-[0.16em] text-[#0d6b50] uppercase">
              {eyebrow}
            </p>
            <h2
              id="booking-cta-heading"
              className="mt-3 text-3xl font-semibold tracking-tight text-neutral-950 sm:text-4xl lg:leading-[1.1]"
            >
              {title}
            </h2>
            <p className="mt-4 text-sm leading-relaxed text-neutral-600">
              {description}
            </p>

            <div className="mt-7 flex flex-wrap items-center gap-4">
              <Link
                href={primaryHref}
                className="inline-flex h-11 items-center gap-2 rounded-md bg-[#0d6b50] px-5 text-sm font-semibold text-white transition-colors hover:bg-[#094e3a] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0d6b50]"
              >
                <span>{primaryLabel}</span>
                <ArrowRight className="size-4" aria-hidden="true" />
              </Link>

              <Link
                href={secondaryHref}
                className="inline-flex items-center gap-1.5 text-sm font-medium text-neutral-700 transition-colors hover:text-[#0d6b50] focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#0d6b50]"
              >
                <span>{secondaryLabel}</span>
                <ArrowRight className="size-4" aria-hidden="true" />
              </Link>
            </div>

            <div className="mt-8 flex flex-wrap items-baseline gap-2.5 border-t border-neutral-200 pt-5">
              <span className="text-lg font-bold tracking-tight text-neutral-950">
                {priceLabel}
              </span>
              <span className="text-xs text-neutral-500">{priceDetail}</span>
            </div>
          </motion.div>

          {/* Train photography */}
          <motion.div
            initial={reduceMotion ? false : "hidden"}
            whileInView="show"
            viewport={{ once: true, amount: "some" }}
            variants={imageVariants}
            className="relative aspect-[16/10] overflow-hidden rounded-2xl bg-neutral-100 lg:col-span-7 lg:aspect-[16/11]"
          >
            <Image
              src={image}
              alt={imageAlt}
              fill
              sizes="(max-width: 1024px) 100vw, 60vw"
              className="object-cover object-center"
            />
          </motion.div>
        </div>
      </div>
    </section>
  )
}
