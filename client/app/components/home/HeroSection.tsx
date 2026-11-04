// app/components/home/HeroSection.tsx
// The first screen a visitor sees.
//
// The community illustration sits against a clean white background that
// matches its image canvas.

'use client'

import Link from 'next/link'
import Image from 'next/image'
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
    <section className="relative w-full overflow-hidden bg-white px-7 pb-16 pt-14 md:px-10 md:pt-20">
      <div className="mx-auto w-full max-w-6xl">
        <div className="grid items-center gap-8 lg:grid-cols-[1.1fr_0.9fr] lg:gap-10">
        <div className="text-center lg:text-left">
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
            leading-[1.08] tracking-tight text-ink md:text-6xl lg:text-left lg:text-[68px]"
        >
          Where creatives{' '}
          {/* The brush underline is a background SVG, so it sits behind the
              text and follows it across a line break. */}
          <em className="font-semibold italic text-azy-red">find</em>{' '}
          each other.
        </motion.h1>

        <motion.p
          custom={2} variants={rise} initial="hidden" animate="show"
          className="mx-auto mb-3 max-w-lg text-[15px] leading-relaxed text-ink-muted md:text-base lg:mx-0"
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
          className="mb-8 flex flex-col items-center justify-center gap-2.5 sm:flex-row lg:justify-start"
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
        </div>

        <motion.div
          custom={5} variants={rise} initial="hidden" animate="show"
          className="mx-auto w-full max-w-[440px] lg:max-w-none"
        >
          <Image
            src="/images/azyheroimg.png"
            alt="Creative people connecting and sharing their work"
            width={440}
            height={358}
            priority
            className="h-auto w-full object-contain"
          />
        </motion.div>
        </div>

        {/* --- Stats ---------------------------------------------------------
            NOTE FOR YOU: these are illustrative figures for the landing page,
            not live counts from the database. Either replace them with real
            numbers before you submit, or reword the section so it does not
            read as a measurement. */}
        <motion.div
          custom={6} variants={rise} initial="hidden" animate="show"
          className="mt-8 flex flex-wrap justify-center gap-x-8 gap-y-5 border-t border-line-faint pt-8 lg:justify-between"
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
