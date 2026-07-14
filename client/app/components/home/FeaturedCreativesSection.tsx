'use client'

import Link from 'next/link'
import { Palette, Building2, Users, MapPin, ArrowRight } from 'lucide-react'

const FEATURED = [
  {
    badge: 'Artist',
    badgeStyle: 'bg-(--surface-red-tint) text-(--azy-red-dark)',
    name: 'Amara Wanjiru',
    location: 'Kilimani, Nairobi',
    thumbBg: 'bg-(--surface-red-tint)',
    icon: <Palette size={28} className="text-(--azy-red)" />,
  },
  {
    badge: 'Space',
    badgeStyle: 'bg-(--surface-green-tint) text-(--azy-green)',
    name: 'The Brush Studio',
    location: 'Westlands, Nairobi',
    thumbBg: 'bg-(--surface-green-tint)',
    icon: <Building2 size={28} className="text-(--azy-green)" />,
  },
  {
    badge: 'Collective',
    badgeStyle: 'bg-[#FBF3DC] text-[#8B6510]',
    name: 'Nairobi Ink Circle',
    location: 'CBD, Nairobi',
    thumbBg: 'bg-[#FBF3DC]',
    icon: <Users size={28} className="text-[#8B6510]" />,
  },
]

export default function FeaturedCreativesSection() {
  return (
    <section className="w-full px-7 py-11 md:px-10">
      <div className="mb-5 flex flex-col items-center gap-2 md:flex-row md:justify-between">
        <div className="text-center md:text-left">
          <div className="mb-2.5 text-[11px] md:text-xs font-medium uppercase tracking-widest text-(--azy-red)">
            Community
          </div>
          <h2 className="font-display text-2xl md:text-3xl font-semibold text-(--text-primary)">
            Featured creatives
          </h2>
        </div>
        <Link
          href="/discover"
          className="flex items-center gap-1 text-xs md:text-sm text-(--azy-red) hover:underline"
        >
          View all <ArrowRight size={12} />
        </Link>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
        {FEATURED.map((item) => (
          <div
            key={item.name}
            className="cursor-pointer overflow-hidden rounded-xl border border-(--border-subtle) bg-white transition-colors hover:border-[rgba(26,24,22,0.2)]"
          >
            <div className={`flex h-[72px] items-center justify-center ${item.thumbBg}`}>
              {item.icon}
            </div>
            <div className="px-3 py-2.5">
              <span className={`mb-1.5 inline-block rounded-full px-1.5 py-0.5 text-[10px] font-medium ${item.badgeStyle}`}>
                {item.badge}
              </span>
              <div className="mb-0.5 text-xs font-medium text-(--text-primary)">{item.name}</div>
              <div className="flex items-center gap-1 text-[11px] text-(--text-muted)">
                <MapPin size={10} /> {item.location}
              </div>
            </div>
          </div>
        ))}
      </div>
    </section>
  )
}