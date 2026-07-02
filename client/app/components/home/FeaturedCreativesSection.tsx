'use client'

import Link from 'next/link'
import { Palette, Building2, Users, MapPin, ArrowRight } from 'lucide-react'

const FEATURED = [
  {
    badge: 'Artist',
    badgeStyle: 'bg-[var(--surface-red-tint)] text-[var(--azy-red-dark)]',
    name: 'Amara Wanjiru',
    location: 'Kilimani, Nairobi',
    thumbBg: 'bg-[var(--surface-red-tint)]',
    icon: <Palette size={28} className="text-[var(--azy-red)]" />,
  },
  {
    badge: 'Space',
    badgeStyle: 'bg-[var(--surface-green-tint)] text-[var(--azy-green)]',
    name: 'The Brush Studio',
    location: 'Westlands, Nairobi',
    thumbBg: 'bg-[var(--surface-green-tint)]',
    icon: <Building2 size={28} className="text-[var(--azy-green)]" />,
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
    <section className="px-7 py-11">
      <div className="mb-5 flex items-baseline justify-between">
        <div>
          <div className="mb-2.5 text-[11px] font-medium uppercase tracking-[0.1em] text-[var(--azy-red)]">
            Community
          </div>
          <h2 className="font-display text-2xl font-semibold text-[var(--text-primary)]">
            Featured creatives
          </h2>
        </div>
        <Link
          href="/discover"
          className="flex items-center gap-1 text-xs text-[var(--azy-red)] hover:underline"
        >
          View all <ArrowRight size={12} />
        </Link>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
        {FEATURED.map((item) => (
          <div
            key={item.name}
            className="cursor-pointer overflow-hidden rounded-xl border border-[var(--border-subtle)] bg-white hover:border-[rgba(26,24,22,0.2)] transition-colors"
          >
            <div className={`flex h-[72px] items-center justify-center ${item.thumbBg}`}>
              {item.icon}
            </div>
            <div className="px-3 py-2.5">
              <span className={`mb-1.5 inline-block rounded-full px-1.5 py-0.5 text-[10px] font-medium ${item.badgeStyle}`}>
                {item.badge}
              </span>
              <div className="mb-0.5 text-xs font-medium text-[var(--text-primary)]">{item.name}</div>
              <div className="flex items-center gap-1 text-[11px] text-[var(--text-muted)]">
                <MapPin size={10} /> {item.location}
              </div>
            </div>
          </div>
        ))}
      </div>
    </section>
  )
}