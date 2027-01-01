"use client";

import Image from "next/image";
import { motion, useReducedMotion, type Variants } from "motion/react";
import type { HeroContent, SearchDefaults } from "@/lib/site-config";
import { JourneySearchForm, type JourneySearchValues } from "@/components/journey-search-form";

interface HeroProps {
  content: HeroContent;
  searchDefaults: SearchDefaults;
  onSearch?: (values: JourneySearchValues) => void;
}

const containerVariants: Variants = {
  hidden: {},
  show: {
    transition: { staggerChildren: 0.12, delayChildren: 0.15 },
  },
};

const itemVariants: Variants = {
  hidden: { opacity: 0, y: 26 },
  show: {
    opacity: 1,
    y: 0,
    transition: { duration: 0.7, ease: [0.22, 1, 0.36, 1] },
  },
};

export function Hero({ content, searchDefaults, onSearch }: HeroProps) {
  const reduceMotion = useReducedMotion();

  return (
    <section
      aria-labelledby="hero-heading"
      className="relative isolate flex min-h-[calc(100svh-4rem)] flex-col justify-end overflow-hidden bg-[#0b0b0b] px-4 pb-8 pt-24 sm:px-6 lg:px-8 lg:pb-10 lg:pt-32"
    >
      {/* Background photo + readability overlays (decorative) */}
      <div aria-hidden="true" className="absolute inset-0">
        <motion.div
          className="absolute inset-0"
          initial={false}
          animate={reduceMotion ? undefined : { scale: [1.04, 1.12] }}
          transition={{ duration: 20, ease: "easeInOut", repeat: Infinity, repeatType: "mirror" }}
        >
          <Image
            src="/images/hero-bg.jpeg"
            alt=""
            fill
            preload
            fetchPriority="high"
            sizes="100vw"
            className="object-cover object-center"
          />
        </motion.div>

        {/* Bottom scrim: strong behind the search form, transparent toward the sky */}
        <div
          className="absolute inset-0"
          style={{
            background:
              "linear-gradient(to top, rgba(4,8,7,0.95) 0%, rgba(4,8,7,0.62) 32%, rgba(4,8,7,0.16) 56%, rgba(4,8,7,0) 76%)",
          }}
        />
        {/* Bottom-left glow: contrast for headline + description only */}
        <div
          className="absolute inset-0"
          style={{
            background:
              "radial-gradient(72% 58% at 14% 80%, rgba(4,8,7,0.72) 0%, rgba(4,8,7,0.28) 48%, rgba(4,8,7,0) 72%)",
          }}
        />
        {/* Subtle cinematic vignette */}
        <div
          className="absolute inset-0"
          style={{
            background:
              "radial-gradient(125% 125% at 50% 42%, rgba(0,0,0,0) 58%, rgba(0,0,0,0.32) 100%)",
          }}
        />
      </div>

      <motion.div
        variants={containerVariants}
        initial={reduceMotion ? false : "hidden"}
        animate="show"
        className="relative z-10 mx-auto flex w-full max-w-[1280px] flex-col gap-6"
      >
        <motion.div variants={itemVariants} className="flex flex-wrap items-center justify-between gap-3">
          <p className="inline-flex items-center gap-2.5 text-[11px] font-semibold uppercase tracking-[0.18em] text-emerald-400">
            <motion.span
              aria-hidden="true"
              className="size-2 rounded-full bg-emerald-400"
              animate={reduceMotion ? undefined : { scale: [1, 1.45, 1], opacity: [1, 0.55, 1] }}
              transition={{ duration: 2, ease: "easeInOut", repeat: Infinity }}
            />
            <span>{content.eyebrow}</span>
          </p>

          <p className="w-fit border border-white/20 bg-black/70 px-3 py-1.5 font-mono text-[11px] font-semibold uppercase tracking-widest text-white backdrop-blur-sm">
            {content.statusBadge}
          </p>
        </motion.div>

        <motion.div variants={itemVariants} className="max-w-3xl space-y-4">
          <h1
            id="hero-heading"
            className="text-4xl font-semibold tracking-tight text-white drop-shadow-[0_2px_12px_rgba(0,0,0,0.6)] sm:text-5xl lg:text-[3.75rem] lg:leading-[1.08]"
          >
            {content.title}{" "}
            <em className="font-serif font-normal italic">{content.titleAccent}</em>
          </h1>
          <p className="max-w-xl text-base leading-relaxed text-neutral-200 drop-shadow-[0_1px_8px_rgba(0,0,0,0.7)] sm:text-lg">
            {content.description}
          </p>
        </motion.div>

        <motion.div variants={itemVariants}>
          <JourneySearchForm initialValues={searchDefaults} onSubmit={onSearch} />
        </motion.div>

        <motion.p
          variants={itemVariants}
          className="text-xs text-neutral-300 drop-shadow-[0_1px_6px_rgba(0,0,0,0.8)]"
        >
          {content.meta.map((item, index) => (
            <span key={item}>
              {index > 0 ? <span aria-hidden="true" className="mx-2.5 text-neutral-500">·</span> : null}
              {item}
            </span>
          ))}
        </motion.p>
      </motion.div>
    </section>
  );
}
