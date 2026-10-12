// app/components/home/StorySection.tsx
// The "why this exists" band. Set on warm paper with a pull-quote treatment,
// so it reads as an editorial aside rather than another feature grid.

'use client'

import { Reveal } from '@/app/components/ui'

export default function StorySection() {
  return (
    <section className="azy-grain w-full bg-paper-warm px-7 py-16 md:px-10">
      <Reveal className="mx-auto max-w-2xl text-center">
        <div className="mb-3 flex items-center justify-center gap-2">
          <span className="h-px w-6 bg-azy-red opacity-50" />
          <span className="azy-eyebrow text-azy-red">Our story</span>
          <span className="h-px w-6 bg-azy-red opacity-50" />
        </div>

        <h2 className="font-display mb-5 text-[26px] font-semibold leading-tight
          tracking-tight text-ink md:text-4xl">
          Built because the gap was too obvious to ignore.
        </h2>

        {/* The opening quote mark is decorative, so it is aria-hidden — a
            screen reader announcing a stray double-quote helps nobody. */}
        <span aria-hidden className="font-display block text-5xl leading-none text-azy-red opacity-20">
          &ldquo;
        </span>

        <p className="mx-auto -mt-2 max-w-xl text-[15px] leading-[1.75] text-ink-muted md:text-[17px]">
          AZY Platform was built by two Kenyan creatives who got tired of watching
          talent go unseen — painters, poets, sculptors and musicians scattered
          across the same city, with no single place to find each other.
        </p>
      </Reveal>
    </section>
  )
}
