// app/components/home/HeroSection.tsx
// The first screen a visitor sees.
//
// The artistic weight here is carried by drawn SVG rather than photography —
// a soft colour wash behind the headline, a hand-drawn underline under the
// emphasised word, and the grain overlay from globals.css. Nothing is a
// bitmap, so it scales to any screen and costs no download.

'use client'

import Link from 'next/link'
import { motion, useReducedMotion } from 'motion/react'
import { ArrowRight } from 'lucide-react'
import { EASE_OUT } from '@/app/components/ui'

const STATS = [
  { value: '1,200+', label: 'Creatives' },
  { value: '340+', label: 'Creative spaces' },
  { value: '80+', label: 'Collectives' },
  { value: '47', label: 'Counties' },
]

export default function HeroSection() {
  const reduce = useReducedMotion()

  // Each element starts slightly lower and fades up, one after another. The
  // custom index drives the delay, so the sequence is declared once here
  // rather than repeated as a magic number on every child.
  const rise = {
    hidden: { opacity: 0, y: reduce ? 0 : 18 },
    show: (i: number) => ({
      opacity: 1,
      y: 0,
      transition: { duration: 0.6, delay: i * 0.08, ease: EASE_OUT },
    }),
  }

  return (
    <section className="azy-grain relative w-full overflow-hidden px-7 pb-16 pt-14 md:px-10 md:pt-20">
      {/* --- Background wash ----------------------------------------------
          Two blurred brand-coloured blobs. At this opacity they read as
          paper that has been painted on, not as a gradient. aria-hidden
          because they carry no meaning. */}
      <div aria-hidden className="pointer-events-none absolute inset-0 -z-10">
        <div className="absolute -left-24 -top-24 h-72 w-72 rounded-full
          bg-azy-red opacity-[0.07] blur-3xl" />
        <div className="absolute -right-20 top-32 h-80 w-80 rounded-full
          bg-azy-green opacity-[0.06] blur-3xl" />
        <div className="absolute bottom-0 left-1/3 h-64 w-64 rounded-full
          bg-azy-ochre opacity-[0.05] blur-3xl" />
      </div>

      <div className="mx-auto max-w-2xl text-center lg:max-w-4xl">
        <motion.div custom={0} variants={rise} initial="hidden" animate="show">
          <span className="inline-flex items-center gap-2 rounded-full border border-line
            bg-paper/70 px-3.5 py-1.5 backdrop-blur-sm">
            <span className="relative flex h-1.5 w-1.5">
              {/* A quiet "live" pulse. Two stacked dots: one static, one
                  expanding and fading. */}
              <span className="absolute inline-flex h-full w-full animate-ping rounded-full
                bg-azy-red opacity-60" />
              <span className="relative inline-flex h-1.5 w-1.5 rounded-full bg-azy-red" />
            </span>
            <span className="azy-eyebrow text-azy-red">
              For those crazy enough to create
            </span>
          </span>
        </motion.div>

        <motion.h1
          custom={1} variants={rise} initial="hidden" animate="show"
          className="font-display mb-5 mt-6 text-center text-[34px] font-semibold
            leading-[1.08] tracking-tight text-ink md:text-6xl lg:text-[68px]"
        >
          Where creatives{' '}
          {/* The brush underline is a background SVG, so it sits behind the
              text and follows it across a line break. */}
          <em className="azy-underline font-semibold italic text-azy-red">find</em>{' '}
          each other.
        </motion.h1>

        <motion.p
          custom={2} variants={rise} initial="hidden" animate="show"
          className="mx-auto mb-3 max-w-lg text-[15px] leading-relaxed text-ink-muted md:text-base"
        >
          Showcase your portfolio, upload photos and video, list artworks for sale,
          discover creative spaces near you, and join the conversation — all in one
          secure platform built for Kenya.
        </motion.p>

        <motion.p
          custom={3} variants={rise} initial="hidden" animate="show"
          className="mb-8 text-[12.5px] text-ink-faint md:text-[13px]"
        >
          Built by creatives, for creatives —{' '}
          <span className="font-medium text-ink">AZY Platform</span> · Nairobi, Kenya
        </motion.p>

        <motion.div
          custom={4} variants={rise} initial="hidden" animate="show"
          className="mb-12 flex flex-col items-center justify-center gap-2.5 sm:flex-row"
        >
          <Link
            href="/auth/register"
            className="group inline-flex items-center gap-2 rounded-xl bg-azy-red px-6 py-3
              text-sm font-medium text-white shadow-[var(--shadow-lift)]
              transition-all duration-200 hover:bg-azy-red-dark hover:shadow-[var(--shadow-float)]
              active:scale-[0.98]"
          >
            Join the community
            {/* The arrow nudges on hover — a small promise that something
                happens when you click. */}
            <ArrowRight size={15} className="transition-transform duration-200
              group-hover:translate-x-0.5" />
          </Link>

          <Link
            href="/auth/login"
            className="inline-flex items-center rounded-xl border border-line-strong
              bg-paper/70 px-6 py-3 text-sm font-medium text-ink backdrop-blur-sm
              transition-colors duration-200 hover:border-ink hover:bg-paper
              active:scale-[0.98]"
          >
            Log in
          </Link>
        </motion.div>

        {/* --- Stats ---------------------------------------------------------
            NOTE FOR YOU: these are illustrative figures for the landing page,
            not live counts from the database. Either replace them with real
            numbers before you submit, or reword the section so it does not
            read as a measurement. */}
        <motion.div
          custom={5} variants={rise} initial="hidden" animate="show"
          className="flex flex-wrap justify-center gap-x-8 gap-y-5 border-t border-line-faint pt-8"
        >
          {STATS.map((stat) => (
            <div key={stat.label} className="min-w-[88px] flex-1 sm:flex-none">
              <div className="font-display text-2xl font-semibold text-ink md:text-[28px]">
                {stat.value}
              </div>
              <div className="mt-0.5 text-[11px] uppercase tracking-wider text-ink-faint">
                {stat.label}
              </div>
            </div>
          ))}
        </motion.div>
      </div>
    </section>
  )
}
