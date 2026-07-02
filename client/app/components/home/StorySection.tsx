'use client'

export default function StorySection() {
  return (
    <section className="bg-[var(--surface-cream)] px-7 py-11">
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6 items-center">
        <div>
          <div className="mb-2.5 text-[11px] font-medium uppercase tracking-[0.1em] text-[var(--azy-red)]">
            Our story
          </div>
          <h2 className="font-display mb-2.5 text-2xl font-semibold text-[var(--text-primary)]">
            Built because the gap was too obvious to ignore.
          </h2>
          <p className="mb-3.5 text-[13px] leading-relaxed text-[var(--text-secondary)]">
            AZY Platform was built by two Kenyan creatives who got tired of watching
            talent go unseen — painters, poets, sculptors and musicians scattered
            across the same city, with no single place to find each other.
          </p>

          <blockquote className="mb-3.5 rounded-r-lg border-l-[3px] border-[var(--azy-red)] bg-white px-5 py-4">
            <p className="font-display text-base italic leading-relaxed text-[var(--text-primary)]">
              &ldquo;Talent alone is not enough when the infrastructure to support it is missing.&rdquo;
            </p>
          </blockquote>
          <p className="pl-5 text-xs text-[var(--text-muted)]">— AZY Platform, Concept Note</p>

          <p className="mt-3.5 text-xs leading-relaxed text-[var(--text-muted)]">
            Built in Nairobi, for every creative in Kenya — connecting artists,
            collectives, creative spaces and enthusiasts in one trusted space.
          </p>
        </div>

        <div className="hidden md:flex min-h-[240px] items-center justify-center rounded-xl border border-[var(--border-faint)] bg-white p-6">
          <StoryIllustration />
        </div>
      </div>
    </section>
  )
}

function StoryIllustration() {
  return (
    <svg width="150" height="190" viewBox="0 0 160 200" fill="none" xmlns="http://www.w3.org/2000/svg">
      <circle cx="60" cy="55" r="22" fill="none" stroke="#1A1816" strokeWidth="2.5" />
      <circle cx="54" cy="50" r="2.5" fill="#1A1816" />
      <circle cx="66" cy="50" r="2.5" fill="#1A1816" />
      <path d="M54 61 Q60 67 66 61" stroke="#1A1816" strokeWidth="2" strokeLinecap="round" fill="none" />
      <path d="M50 30 Q58 20 68 22" stroke="#1A1816" strokeWidth="2.5" strokeLinecap="round" fill="none" />
      <path d="M52 77 Q60 83 68 77 L72 112 Q66 120 60 122 Q54 120 48 112 Z" fill="#1A1816" />
      <path d="M48 112 L34 132" stroke="#1A1816" strokeWidth="2.5" strokeLinecap="round" />
      <path d="M72 112 L86 132" stroke="#1A1816" strokeWidth="2.5" strokeLinecap="round" />
      <circle cx="110" cy="70" r="18" fill="none" stroke="#1A1816" strokeWidth="2.5" />
      <circle cx="105" cy="65" r="2.5" fill="#1A1816" />
      <circle cx="115" cy="65" r="2.5" fill="#1A1816" />
      <path d="M105 76 Q110 82 115 76" stroke="#1A6B3A" strokeWidth="2" strokeLinecap="round" fill="none" />
      <path d="M96 88 Q108 94 116 88 L118 116 Q114 124 110 126 Q106 124 102 116 Z" fill="#F5E1DE" stroke="#1A1816" strokeWidth="2" />
      <path d="M102 116 L92 136" stroke="#1A1816" strokeWidth="2" strokeLinecap="round" />
      <path d="M118 116 L128 136" stroke="#1A1816" strokeWidth="2" strokeLinecap="round" />
    </svg>
  )
}