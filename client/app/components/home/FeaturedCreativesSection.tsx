// app/components/home/FeaturedCreativesSection.tsx
//
// NOTE FOR YOU: these three cards are ILLUSTRATIVE, not live data — the
// landing page is public and the real directory sits behind a login. Either
// leave them as an example of what the platform holds, or say so in a caption
// before you submit. Do not present them as real accounts.

'use client'

import { Building2, MapPin, Palette, Users } from 'lucide-react'
import { Reveal } from '@/app/components/ui'

const FEATURED = [
  {
    badge: 'Artist',
    badgeStyle: 'bg-azy-red-soft text-azy-red-dark',
    name: 'Amara Wanjiru',
    discipline: 'Painter · Mixed media',
    location: 'Kilimani, Nairobi',
    thumbBg: 'bg-azy-red-soft',
    icon: <Palette size={26} className="text-azy-red" />,
  },
  {
    badge: 'Space',
    badgeStyle: 'bg-azy-green-soft text-azy-green',
    name: 'The Brush Studio',
    discipline: 'Studio · Open to hire',
    location: 'Westlands, Nairobi',
    thumbBg: 'bg-azy-green-soft',
    icon: <Building2 size={26} className="text-azy-green" />,
  },
  {
    badge: 'Collective',
    badgeStyle: 'bg-azy-ochre-soft text-azy-ochre',
    name: 'Nairobi Ink Circle',
    discipline: 'Writing · 24 members',
    location: 'CBD, Nairobi',
    thumbBg: 'bg-azy-ochre-soft',
    icon: <Users size={26} className="text-azy-ochre" />,
  },
]

export default function FeaturedCreativesSection() {
  return (
    <section className="mx-auto w-full max-w-5xl px-7 py-16 md:px-10">
      <Reveal className="mb-10 text-center">
        <div className="mb-3 flex items-center justify-center gap-2">
          <span className="h-px w-6 bg-azy-red opacity-50" />
          <span className="azy-eyebrow text-azy-red">Community</span>
          <span className="h-px w-6 bg-azy-red opacity-50" />
        </div>
        <h2 className="font-display text-[26px] font-semibold tracking-tight text-ink md:text-4xl">
          The kind of people you&rsquo;ll meet.
        </h2>
      </Reveal>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        {FEATURED.map((item, i) => (
          <Reveal key={item.name} delay={i * 0.08}>
            <div className="group h-full overflow-hidden rounded-2xl border border-line bg-paper
              transition-all duration-200 hover:-translate-y-1 hover:border-line-strong
              hover:shadow-[var(--shadow-lift)]">
              <div className={`azy-grain flex h-24 items-center justify-center ${item.thumbBg}`}>
                <span className="transition-transform duration-300 group-hover:scale-110">
                  {item.icon}
                </span>
              </div>

              <div className="px-4 py-3.5">
                <span className={`mb-2 inline-block rounded-full px-2 py-0.5 text-[10px]
                  font-medium ${item.badgeStyle}`}>
                  {item.badge}
                </span>
                <div className="mb-0.5 text-[13.5px] font-medium text-ink">{item.name}</div>
                <div className="mb-1.5 text-[11px] text-ink-muted">{item.discipline}</div>
                <div className="flex items-center gap-1 text-[11px] text-ink-faint">
                  <MapPin size={10} /> {item.location}
                </div>
              </div>
            </div>
          </Reveal>
        ))}
      </div>
    </section>
  )
}
