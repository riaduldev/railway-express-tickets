"use client"

import Image from "next/image"
import Link from "next/link"
import { ArrowRight } from "lucide-react"
import { motion, useReducedMotion, type Variants } from "motion/react"
import type { PopularRoute } from "@/lib/routes-data"

interface PopularRoutesSectionProps {
  routes: readonly PopularRoute[]
  eyebrow?: string
  title?: string
  viewAllHref?: string
  viewAllLabel?: string
}

const headerVariants: Variants = {
  hidden: { opacity: 0, y: 20 },
  show: {
    opacity: 1,
    y: 0,
    transition: { duration: 0.6, ease: [0.22, 1, 0.36, 1] },
  },
}

const gridVariants: Variants = {
  hidden: {},
  show: {
    transition: { staggerChildren: 0.1, delayChildren: 0.1 },
  },
}

const cardVariants: Variants = {
  hidden: { opacity: 0, y: 24 },
  show: {
    opacity: 1,
    y: 0,
    transition: { duration: 0.6, ease: [0.22, 1, 0.36, 1] },
  },
}

function RouteBentoCard({
  route,
  className = "",
  sizes,
  titleClassName = "text-lg sm:text-xl",
}: {
  route: PopularRoute
  className?: string
  sizes: string
  titleClassName?: string
}) {
  return (
    <motion.div variants={cardVariants} className={className}>
      <Link
        href="/trains"
        className="group relative block h-full w-full overflow-hidden rounded-xl bg-neutral-900 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0d6b50]"
      >
        {route.image ? (
          <Image
            src={route.image}
            alt={route.imageAlt || `${route.fromCity} to ${route.toCity} rail route`}
            fill
            sizes={sizes}
            className="object-cover object-center transition-transform duration-500 ease-out group-hover:scale-105"
          />
        ) : null}

        <div
          aria-hidden="true"
          className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/25 to-transparent transition-opacity duration-300 group-hover:from-black/85"
        />

        <div className="relative z-10 flex h-full flex-col justify-end p-5 sm:p-6">
          <p
            className={`flex items-center gap-2 font-semibold tracking-tight text-white ${titleClassName}`}
          >
            <span>{route.fromCity}</span>
            <ArrowRight
              className="size-4 shrink-0 text-emerald-300 transition-transform duration-300 group-hover:translate-x-0.5"
              aria-hidden="true"
            />
            <span>{route.toCity}</span>
          </p>

          {route.bengaliPair ? (
            <p className="mt-1 text-xs font-medium text-white/80">
              {route.bengaliPair}
            </p>
          ) : null}

          <p className="mt-1.5 text-xs text-white/75 sm:text-[13px]">
            {route.tagline ? `${route.tagline} · ` : `${route.frequency} · `}
            {route.duration}
          </p>
        </div>
      </Link>
    </motion.div>
  )
}

export function PopularRoutesSection({
  routes,
  eyebrow = "Popular Routes",
  title = "Where are you heading today?",
  viewAllHref = "/routes",
  viewAllLabel = "All routes",
}: PopularRoutesSectionProps) {
  const reduceMotion = useReducedMotion()
  const [featured, wide, firstSmall, secondSmall] = routes

  if (!featured) return null

  return (
    <section
      aria-labelledby="home-popular-routes-heading"
      className="bg-[#f7f8f7] px-4 py-16 text-neutral-950 sm:px-6 sm:py-20 lg:px-8 lg:py-24"
    >
      <div className="mx-auto max-w-[1280px]">
        <motion.div
          className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between"
          initial={reduceMotion ? false : "hidden"}
          whileInView="show"
          viewport={{ once: true, amount: "some" }}
          variants={headerVariants}
        >
          <div>
            <p className="text-[11px] font-semibold tracking-[0.18em] text-[#0d6b50] uppercase">
              {eyebrow}
            </p>
            <h2
              id="home-popular-routes-heading"
              className="mt-2.5 max-w-md text-3xl font-semibold tracking-tight text-neutral-950 sm:text-4xl lg:text-[2.6rem] lg:leading-[1.1]"
            >
              {title}
            </h2>
          </div>

          <Link
            href={viewAllHref}
            className="inline-flex w-fit items-center gap-1.5 text-sm font-medium text-[#0d6b50] transition-colors hover:text-[#094e3a] focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#0d6b50]"
          >
            <span>{viewAllLabel}</span>
            <ArrowRight className="size-4" aria-hidden="true" />
          </Link>
        </motion.div>

        <motion.div
          className="mt-10 grid grid-cols-1 gap-4 lg:mt-12 lg:grid-cols-2 lg:gap-5"
          initial={reduceMotion ? false : "hidden"}
          whileInView="show"
          viewport={{ once: true, amount: "some" }}
          variants={gridVariants}
        >
          {/* Featured left card */}
          <RouteBentoCard
            route={featured}
            sizes="(max-width: 1024px) 100vw, 50vw"
            titleClassName="text-xl sm:text-2xl"
            className="aspect-[4/3] sm:aspect-[16/10] lg:aspect-auto lg:min-h-[460px]"
          />

          {/* Right column: wide top card + two compact cards */}
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:gap-5">
            {wide ? (
              <RouteBentoCard
                route={wide}
                sizes="(max-width: 1024px) 100vw, 50vw"
                titleClassName="text-lg sm:text-2xl"
                className="aspect-[16/10] sm:col-span-2 lg:aspect-auto lg:min-h-[235px]"
              />
            ) : null}

            {firstSmall ? (
              <RouteBentoCard
                route={firstSmall}
                sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 25vw"
                className="aspect-[4/3] lg:aspect-auto lg:min-h-[205px]"
              />
            ) : null}

            {secondSmall ? (
              <RouteBentoCard
                route={secondSmall}
                sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 25vw"
                className="aspect-[4/3] lg:aspect-auto lg:min-h-[205px]"
              />
            ) : null}
          </div>
        </motion.div>
      </div>
    </section>
  )
}
