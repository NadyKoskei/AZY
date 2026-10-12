// app/components/home/CtaBanner.tsx
// The dark band near the foot of the landing page — the one moment the layout
// inverts to near-black, so the final call to action is impossible to scroll
// past without noticing.

'use client'

import Link from 'next/link'
import { motion } from 'motion/react'
import { ArrowRight } from 'lucide-react'

export default function CtaBanner() {
  return (
    <div className="w-full px-7 pb-14 md:px-10">
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true, margin: '-80px' }}
        transition={{ duration: 0.55, ease: [0.22, 1, 0.36, 1] }}
        className="azy-grain relative mx-auto flex max-w-5xl flex-col items-center
          justify-between gap-5 overflow-hidden rounded-3xl bg-canvas p-9 sm:flex-row md:p-11"
      >
        {/* A wash of brand colour inside the dark panel, so it is not a flat
            black rectangle. */}
        <div aria-hidden className="pointer-events-none absolute inset-0">
          <div className="absolute -right-16 -top-16 h-56 w-56 rounded-full
            bg-azy-red opacity-20 blur-3xl" />
          <div className="absolute -bottom-20 left-8 h-56 w-56 rounded-full
            bg-azy-green opacity-15 blur-3xl" />
        </div>

        <div className="relative text-center sm:text-left">
          <h2 className="font-display mb-1.5 text-2xl font-semibold text-white md:text-[28px]">
            Ready to join the movement?
          </h2>
          <p className="text-[13px] text-white/55">
            Free to join. Built for Kenya&rsquo;s creative community.
          </p>
        </div>

        <Link
          href="/auth/register"
          className="group relative inline-flex shrink-0 items-center gap-2 whitespace-nowrap
            rounded-xl bg-azy-red px-6 py-3 text-sm font-medium text-white
            transition-all duration-200 hover:bg-azy-red-dark active:scale-[0.98]"
        >
          Get started — it&rsquo;s free
          <ArrowRight size={15} className="transition-transform duration-200
            group-hover:translate-x-0.5" />
        </Link>
      </motion.div>
    </div>
  )
}
