'use client'

import { BookOpen, Mic, Palette } from 'lucide-react'
import { Reveal } from '@/app/components/ui'

const DISCIPLINES = [
  {
    // lucide components, not Tabler CSS classes: the Tabler icon font was
    // never loaded in app/layout.tsx, so `<i class="ti ti-palette">` showed
    // nothing at all.
    icon: <Palette size={17} />,
    iconStyle: 'bg-azy-red-soft text-azy-red',
    name: 'Visual arts',
    types: ['Painting', 'Sculpture', 'Photography', 'Illustration', 'Mixed media', 'Craft'],
    desc: 'Artists who express through sight — creating work you can see, touch, and hang on a wall or stand before in a gallery.',
  },
  {
    icon: <Mic size={17} />,
    iconStyle: 'bg-paper-deep text-ink',
    name: 'Performative arts',
    types: ['Music', 'Dance', 'Theatre', 'Spoken word', 'Stand-up'],
    desc: 'Artists who create through presence — using their body, voice, and movement to tell stories and stir emotion in real time.',
  },
  {
    icon: <BookOpen size={17} />,
    iconStyle: 'bg-azy-ochre-soft text-azy-ochre',
    name: 'Literary arts',
    types: ['Poetry', 'Fiction', 'Creative writing', 'Blogging', 'Screenwriting'],
    desc: 'Artists who wield words — crafting narratives, verses, and stories that live on the page or echo from a stage.',
  },
]

export default function CreativityFormsSection() {
  return (
    <section className="mx-auto w-full max-w-5xl px-7 py-16 md:px-10">
      <Reveal className="mb-10 text-center">
        <div className="mb-3 flex items-center justify-center gap-2">
          <span className="h-px w-6 bg-azy-red opacity-50" />
          <span className="azy-eyebrow text-azy-red">What we celebrate</span>
          <span className="h-px w-6 bg-azy-red opacity-50" />
        </div>
        <h2 className="font-display mb-3 text-[26px] font-semibold tracking-tight text-ink md:text-4xl">
          Creativity in all its forms.
        </h2>
        <p className="mx-auto max-w-lg text-[14.5px] leading-relaxed text-ink-muted md:text-base">
          From paint on canvas to words on a page, from a stage to a studio — AZY Platform
          is home to every kind of creative expression.
        </p>
      </Reveal>

      <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
        {DISCIPLINES.map((d, i) => (
          <Reveal key={d.name} delay={i * 0.08}>
          <div
            className="flex h-full flex-col gap-3.5 rounded-2xl border border-line bg-paper p-6
              transition-all duration-200 hover:-translate-y-1 hover:border-line-strong
              hover:shadow-[var(--shadow-lift)]"
          >
            <div className="flex items-center gap-2.5">
              <div className={`flex h-9 w-9 items-center justify-center rounded-xl ${d.iconStyle}`}>
                {d.icon}
              </div>
              <div className="text-sm font-medium text-ink">{d.name}</div>
            </div>

            <div className="flex flex-wrap gap-1.5">
              {d.types.map((type) => (
                <span
                  key={type}
                  className="rounded-full bg-paper-deep px-2 py-0.5 text-[10px] text-ink-muted"
                >
                  {type}
                </span>
              ))}
            </div>

            <p className="text-[12.5px] leading-relaxed text-ink-muted">{d.desc}</p>

            <div className="azy-grain mt-auto flex min-h-[100px] items-center justify-center
              rounded-xl border border-line-faint bg-paper-warm p-3">
              <DisciplineIllustration name={d.name} />
            </div>
          </div>
          </Reveal>
        ))}
      </div>
    </section>
  )
}

function DisciplineIllustration({ name }: { name: string }) {
  if (name === 'Visual arts') {
    return (
      <svg width="100" height="70" viewBox="0 0 100 70" fill="none" xmlns="http://www.w3.org/2000/svg">
        <rect x="10" y="8" width="50" height="54" rx="4" fill="none" stroke="#1A1816" strokeWidth="2" />
        <rect x="16" y="14" width="38" height="24" rx="2" fill="#F5E1DE" />
        <circle cx="28" cy="26" r="6" fill="#C8332A" opacity="0.7" />
        <path d="M16 44 L28 34 L38 42 L46 36 L54 44" stroke="#1A1816" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" fill="none" />
        <rect x="16" y="48" width="20" height="2" rx="1" fill="#1A1816" opacity="0.3" />
        <rect x="16" y="53" width="30" height="2" rx="1" fill="#1A1816" opacity="0.2" />
        <path d="M68 12 L72 62" stroke="#1A1816" strokeWidth="3" strokeLinecap="round" />
        <ellipse cx="70" cy="10" rx="8" ry="5" fill="#C8332A" />
        <path d="M66 20 Q78 28 66 36 Q78 44 66 52" stroke="#1A1816" strokeWidth="1.5" strokeLinecap="round" fill="none" opacity="0.4" />
      </svg>
    )
  }

  if (name === 'Performative arts') {
    return (
      <svg width="100" height="70" viewBox="0 0 100 70" fill="none" xmlns="http://www.w3.org/2000/svg">
        <ellipse cx="50" cy="62" rx="30" ry="5" fill="#1A1816" opacity="0.08" />
        <rect x="44" y="30" width="12" height="22" rx="6" fill="none" stroke="#1A1816" strokeWidth="2.5" />
        <circle cx="50" cy="22" r="9" fill="none" stroke="#1A1816" strokeWidth="2.5" />
        <path d="M37 38 Q34 48 50 52 Q66 48 63 38" stroke="#1A1816" strokeWidth="2" strokeLinecap="round" fill="none" />
        <path d="M50 52 L50 60" stroke="#1A1816" strokeWidth="2" strokeLinecap="round" />
        <path d="M44 60 L56 60" stroke="#1A1816" strokeWidth="2" strokeLinecap="round" />
        <path d="M20 25 Q26 20 22 14" stroke="#1A1816" strokeWidth="1.5" strokeLinecap="round" fill="none" opacity="0.4" />
        <path d="M15 28 Q20 22 16 16" stroke="#1A1816" strokeWidth="1.5" strokeLinecap="round" fill="none" opacity="0.3" />
        <path d="M80 25 Q74 20 78 14" stroke="#1A1816" strokeWidth="1.5" strokeLinecap="round" fill="none" opacity="0.4" />
        <path d="M85 28 Q80 22 84 16" stroke="#1A1816" strokeWidth="1.5" strokeLinecap="round" fill="none" opacity="0.3" />
        <circle cx="50" cy="22" r="3" fill="#C8332A" />
      </svg>
    )
  }

  return (
    <svg width="100" height="70" viewBox="0 0 100 70" fill="none" xmlns="http://www.w3.org/2000/svg">
      <rect x="20" y="8" width="44" height="56" rx="4" fill="none" stroke="#1A1816" strokeWidth="2.5" />
      <rect x="20" y="8" width="44" height="56" rx="4" fill="#FDFBF8" />
      <rect x="20" y="8" width="6" height="56" rx="3" fill="#1A1816" />
      <rect x="32" y="18" width="24" height="2" rx="1" fill="#1A1816" opacity="0.6" />
      <rect x="32" y="24" width="28" height="2" rx="1" fill="#1A1816" opacity="0.4" />
      <rect x="32" y="30" width="20" height="2" rx="1" fill="#1A1816" opacity="0.4" />
      <rect x="32" y="36" width="26" height="2" rx="1" fill="#C8332A" opacity="0.8" />
      <rect x="32" y="42" width="22" height="2" rx="1" fill="#1A1816" opacity="0.4" />
      <rect x="32" y="48" width="28" height="2" rx="1" fill="#1A1816" opacity="0.3" />
      <path d="M72 18 L78 14 L84 18 L82 28 L74 28 Z" fill="none" stroke="#1A1816" strokeWidth="2" strokeLinejoin="round" />
      <path d="M76 12 L78 6 L80 12" stroke="#C8332A" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" fill="none" />
      <circle cx="78" cy="6" r="2" fill="#C8332A" />
    </svg>
  )
}