'use client'

import Link from 'next/link'

const STATS = [
  { value: '1,200+', label: 'Creatives' },
  { value: '340+', label: 'Creative spaces' },
  { value: '80+', label: 'Collectives' },
  { value: '47', label: 'Counties' },
]

export default function HeroSection() {
  return (
    <section className="grid grid-cols-1 md:grid-cols-[1fr_220px] gap-6 items-start px-7 pt-14 pb-12">
      <div>
        <div className="mb-3.5 text-[11px] font-medium uppercase tracking-[0.12em] text-[var(--azy-red)]">
          Kenya&rsquo;s creative community
        </div>

        <h1 className="font-display mb-3.5 text-4xl md:text-[42px] font-semibold leading-[1.1] tracking-tight text-[var(--text-primary)]">
          Where Kenyan creatives <em className="text-[var(--azy-red)] not-italic font-semibold italic">find</em> each other.
        </h1>

        <p className="mb-2 max-w-md text-sm leading-relaxed text-[var(--text-secondary)]">
          Showcase your portfolio, list artworks for sale, discover creative spaces,
          and join the conversation — all in one secure platform built for Kenya.
        </p>

        <p className="mb-6 text-xs text-[var(--text-muted)]">
          Built by creatives, for creatives — <span className="font-medium text-[var(--text-primary)]">AZY Platform</span> · Nairobi, Kenya
        </p>

        <div className="mb-9 flex items-center gap-2.5">
          <Link
            href="/register"
            className="rounded-lg bg-[var(--azy-red)] px-5 py-2.5 text-[13px] font-medium text-white hover:bg-[var(--azy-red-dark)] transition-colors"
          >
            Join the community
          </Link>
          <Link
            href="/discover"
            className="rounded-lg border border-[rgba(26,24,22,0.3)] px-5 py-2.5 text-[13px] font-medium text-[var(--text-primary)] hover:border-[var(--text-primary)] transition-colors"
          >
            Explore the platform
          </Link>
        </div>

        <div className="flex gap-6">
          {STATS.map((stat) => (
            <div key={stat.label}>
              <div className="font-display text-xl font-semibold text-[var(--text-primary)]">
                {stat.value}
              </div>
              <div className="mt-0.5 text-[11px] text-[var(--text-muted)]">{stat.label}</div>
            </div>
          ))}
        </div>
      </div>

      <div className="hidden md:flex min-h-[220px] items-center justify-center rounded-xl border border-[var(--border-faint)] bg-[var(--surface-cream)] p-6">
        <HeroIllustration />
      </div>
    </section>
  )
}

function HeroIllustration() {
  return (
    <svg width="150" height="190" viewBox="0 0 160 200" fill="none" xmlns="http://www.w3.org/2000/svg">
      <circle cx="80" cy="48" r="24" fill="none" stroke="#1A1816" strokeWidth="3" />
      <circle cx="73" cy="43" r="3" fill="#1A1816" />
      <circle cx="87" cy="43" r="3" fill="#1A1816" />
      <path d="M73 55 Q80 62 87 55" stroke="#1A1816" strokeWidth="2.5" strokeLinecap="round" fill="none" />
      <path d="M60 28 Q70 16 80 18 Q90 16 100 28" stroke="#1A1816" strokeWidth="3" strokeLinecap="round" fill="none" />
      <path d="M68 72 Q80 78 92 72 L96 108 Q90 118 80 120 Q70 118 64 108 Z" fill="#1A1816" />
      <path d="M64 108 L46 132 Q42 140 50 142" stroke="#1A1816" strokeWidth="2.5" strokeLinecap="round" fill="none" />
      <path d="M96 108 L114 132 Q118 140 110 142" stroke="#1A1816" strokeWidth="2.5" strokeLinecap="round" fill="none" />
      <rect x="28" y="82" width="28" height="36" rx="4" fill="none" stroke="#1A1816" strokeWidth="2.5" />
      <rect x="32" y="88" width="8" height="4" rx="1" fill="#1A1816" />
      <rect x="32" y="96" width="20" height="2" rx="1" fill="#C8332A" />
      <rect x="32" y="101" width="15" height="2" rx="1" fill="#C8332A" />
      <rect x="32" y="106" width="18" height="2" rx="1" fill="#C8332A" />
      <path d="M42 82 L50 70" stroke="#1A1816" strokeWidth="2.5" strokeLinecap="round" />
      <path d="M34 79 L28 68 L36 64" stroke="#1A1816" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" />
      <circle cx="24" cy="62" r="5" fill="#1A6B3A" />
      <circle cx="112" cy="88" r="12" fill="none" stroke="#1A1816" strokeWidth="2" />
      <path d="M108 86 L116 86 M112 82 L112 90" stroke="#1A1816" strokeWidth="2" strokeLinecap="round" />
      <path d="M110 155 Q80 168 50 155" stroke="#1A1816" strokeWidth="2" strokeLinecap="round" fill="none" opacity="0.3" strokeDasharray="4 3" />
    </svg>
  )
}
