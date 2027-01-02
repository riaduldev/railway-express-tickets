"use client"

import { useMemo, useState } from "react"
import Image from "next/image"
import Link from "next/link"
import { ArrowRight, ChevronRight } from "lucide-react"
import {
  AnimatePresence,
  motion,
  useReducedMotion,
  type Variants,
} from "motion/react"
import type {
  BoardingTip,
  DepartureAvailability,
  DepartureEntry,
} from "@/lib/station-data"

interface KamalapurDeparturesProps {
  departures: readonly DepartureEntry[]
  tips: readonly BoardingTip[]
  stationImage?: string
  stationImageAlt?: string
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

const tipsListVariants: Variants = {
  hidden: {},
  show: {
    transition: { staggerChildren: 0.08, delayChildren: 0.08 },
  },
}

const tipItemVariants: Variants = {
  hidden: { opacity: 0, y: 16 },
  show: {
    opacity: 1,
    y: 0,
    transition: { duration: 0.45, ease: EASE },
  },
}

function availabilityDotClass(status: DepartureAvailability) {
  switch (status) {
    case "available":
      return "bg-emerald-500"
    case "low":
      return "bg-amber-500"
    case "sold-out":
      return "bg-neutral-300"
  }
}

function availabilityTextClass(status: DepartureAvailability) {
  switch (status) {
    case "available":
      return "text-neutral-700"
    case "low":
      return "text-amber-700 font-medium"
    case "sold-out":
      return "text-neutral-400"
  }
}

export function KamalapurDepartures({
  departures,
  tips,
  stationImage = "/images/station-kamalapur.jpg",
  stationImageAlt = "Kamalapur Railway Station iconic white scalloped canopy arches in Dhaka",
}: KamalapurDeparturesProps) {
  const reduceMotion = useReducedMotion()
  const [selectedDestination, setSelectedDestination] = useState<string>("All")

  const tabs = useMemo(() => {
    const counts = new Map<string, number>()
    for (const entry of departures) {
      counts.set(entry.destination, (counts.get(entry.destination) ?? 0) + 1)
    }
    return [
      { label: "All", count: departures.length },
      ...Array.from(counts.entries()).map(([label, count]) => ({
        label,
        count,
      })),
    ]
  }, [departures])

  const filteredDepartures = useMemo(() => {
    if (selectedDestination === "All") return departures
    return departures.filter((entry) => entry.destination === selectedDestination)
  }, [departures, selectedDestination])

  return (
    <section
      aria-labelledby="kamalapur-heading"
      className="border-t border-neutral-200/80 bg-white px-4 py-16 text-neutral-950 sm:px-6 sm:py-20 lg:px-8 lg:py-24"
    >
      <div className="mx-auto max-w-[1280px]">
        {/* Header */}
        <motion.div
          className="flex flex-col gap-4 md:flex-row md:items-end md:justify-between"
          initial={reduceMotion ? false : "hidden"}
          whileInView="show"
          viewport={{ once: true, amount: "some" }}
          variants={fadeUpVariants}
        >
          <h2
            id="kamalapur-heading"
            className="text-3xl font-semibold tracking-tight text-neutral-950 sm:text-4xl lg:text-[2.6rem] lg:leading-[1.1]"
          >
            Kamalapur, right now.
          </h2>
          <p className="max-w-sm text-sm leading-relaxed text-neutral-600 md:text-right">
            Most intercity trains from Dhaka depart from Kamalapur Railway
            Station. See sample departures today, then pick your seat.
          </p>
        </motion.div>

        {/* Main 2-column station + timetable grid */}
        <div className="mt-10 grid grid-cols-1 gap-10 lg:mt-12 lg:grid-cols-12 lg:items-start lg:gap-12">
          {/* Station photo */}
          <motion.figure
            className="lg:col-span-5"
            initial={reduceMotion ? false : "hidden"}
            whileInView="show"
            viewport={{ once: true, amount: "some" }}
            variants={fadeUpVariants}
          >
            <div className="relative aspect-[4/3] overflow-hidden rounded-xl bg-neutral-100 sm:aspect-[4/4]">
              <Image
                src={stationImage}
                alt={stationImageAlt}
                fill
                sizes="(max-width: 1024px) 100vw, 42vw"
                className="object-cover object-center"
              />
            </div>
            <figcaption className="mt-3.5 space-y-0.5">
              <p className="text-sm font-semibold text-neutral-900">
                Kamalapur Railway Station, Dhaka
              </p>
              <p className="text-xs font-medium text-neutral-500">
                কমলাপুর রেলওয়ে স্টেশন
              </p>
              <p className="pt-0.5 text-xs text-neutral-500">
                Opened in 1968, designed by Daniel Dunham and Robert Boughey.
              </p>
            </figcaption>
          </motion.figure>

          {/* Interactive Departure Board */}
          <motion.div
            className="lg:col-span-7"
            initial={reduceMotion ? false : "hidden"}
            whileInView="show"
            viewport={{ once: true, amount: "some" }}
            variants={fadeUpVariants}
          >
            <div className="flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
              <div>
                <h3 className="text-base font-semibold tracking-tight text-neutral-950">
                  Departures from Kamalapur
                </h3>
                <p className="mt-1 flex items-center gap-2 text-xs text-neutral-500">
                  <span
                    aria-hidden="true"
                    className="size-1.5 rounded-full bg-emerald-500"
                  />
                  <span>DEMO timetable · sample schedule</span>
                </p>
              </div>
              <Link
                href="/trains"
                className="inline-flex w-fit items-center gap-1 text-xs font-semibold text-[#0d6b50] transition-colors hover:text-[#094e3a] focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#0d6b50]"
              >
                <span>Full timetable</span>
                <ArrowRight className="size-3.5" aria-hidden="true" />
              </Link>
            </div>

            {/* Destination Filter Tabs */}
            <div
              role="tablist"
              aria-label="Filter departures by destination"
              className="mt-5 flex flex-wrap gap-x-5 gap-y-2 border-b border-neutral-200"
            >
              {tabs.map((tab) => {
                const active = selectedDestination === tab.label
                return (
                  <button
                    key={tab.label}
                    type="button"
                    role="tab"
                    aria-selected={active}
                    onClick={() => setSelectedDestination(tab.label)}
                    className={`relative pb-2.5 text-xs font-medium transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0d6b50] ${
                      active
                        ? "text-neutral-950"
                        : "text-neutral-500 hover:text-neutral-800"
                    }`}
                  >
                    <span>{tab.label}</span>
                    <span className="ml-1 text-[11px] text-neutral-400">
                      {tab.count}
                    </span>
                    {active ? (
                      <motion.span
                        layoutId="departure-tab-underline"
                        transition={{ duration: 0.28, ease: EASE }}
                        className="absolute inset-x-0 -bottom-px h-0.5 bg-[#0d6b50]"
                      />
                    ) : null}
                  </button>
                )
              })}
            </div>

            {/* Rows */}
            <div className="divide-y divide-neutral-200/80 border-b border-neutral-200/80">
              <AnimatePresence mode="popLayout" initial={false}>
                {filteredDepartures.map((entry) => {
                  const isSoldOut = entry.availability === "sold-out"
                  return (
                    <motion.div
                      key={entry.id}
                      layout={!reduceMotion}
                      initial={reduceMotion ? false : { opacity: 0, y: 10 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={reduceMotion ? undefined : { opacity: 0, y: -8 }}
                      transition={{ duration: 0.25, ease: EASE }}
                    >
                      <Link
                        href="/trains"
                        className="group flex items-center justify-between gap-4 py-4 transition-colors hover:bg-neutral-50 focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-[#0d6b50] sm:px-2"
                      >
                        <div className="flex min-w-0 items-center gap-4 sm:gap-6">
                          <span
                            className={`w-12 shrink-0 font-mono text-sm font-semibold tabular-nums ${
                              isSoldOut ? "text-neutral-400" : "text-neutral-950"
                            }`}
                          >
                            {entry.time}
                          </span>
                          <div className="min-w-0">
                            <p
                              className={`truncate text-sm font-semibold ${
                                isSoldOut ? "text-neutral-400" : "text-neutral-900"
                              }`}
                            >
                              {entry.trainName}
                            </p>
                            <p className="truncate text-xs text-neutral-500">
                              to {entry.destination}
                            </p>
                          </div>
                        </div>

                        <div className="flex shrink-0 items-center gap-3 sm:gap-5">
                          <span
                            className={`inline-flex items-center gap-1.5 text-xs ${availabilityTextClass(
                              entry.availability
                            )}`}
                          >
                            <span
                              aria-hidden="true"
                              className={`size-1.5 rounded-full ${availabilityDotClass(
                                entry.availability
                              )}`}
                            />
                            {entry.seatsLabel}
                          </span>
                          <ChevronRight
                            className="size-4 text-neutral-300 transition-transform duration-200 group-hover:translate-x-0.5 group-hover:text-neutral-600"
                            aria-hidden="true"
                          />
                        </div>
                      </Link>
                    </motion.div>
                  )
                })}
              </AnimatePresence>
            </div>

            <p className="mt-3 text-[11px] text-neutral-500">
              DEMO DATA — Sample schedule for layout preview only. Not an
              official Bangladesh Railway timetable or live inventory.
            </p>
          </motion.div>
        </div>

        {/* Before you board strip */}
        <motion.div
          className="mt-16 grid grid-cols-1 gap-8 sm:grid-cols-2 lg:mt-20 lg:grid-cols-5 lg:gap-7"
          initial={reduceMotion ? false : "hidden"}
          whileInView="show"
          viewport={{ once: true, amount: "some" }}
          variants={tipsListVariants}
        >
          <motion.div
            variants={tipItemVariants}
            className="border-t-2 border-neutral-950 pt-4 sm:col-span-2 lg:col-span-1"
          >
            <h3 className="text-sm font-semibold tracking-tight text-neutral-950">
              Before you board
            </h3>
          </motion.div>

          {tips.map((tip) => (
            <motion.div
              key={tip.id}
              variants={tipItemVariants}
              className="border-t border-neutral-200 pt-4"
            >
              <h4 className="text-xs font-semibold text-neutral-900">
                {tip.title}
              </h4>
              <p className="mt-1.5 text-xs leading-relaxed text-neutral-500">
                {tip.description}
              </p>
            </motion.div>
          ))}
        </motion.div>
      </div>
    </section>
  )
}
