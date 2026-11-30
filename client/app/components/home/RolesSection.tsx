// app/components/home/RolesSection.tsx
// The four account types, as the entry point to registration.
//
// Each card links straight to /auth/register with ?role= pre-filled, which
// RegisterForm reads via useSearchParams to pre-select the matching option.

'use client'

import Link from 'next/link'
import { Building2, Heart, Palette, Users } from 'lucide-react'
import { Reveal } from '@/app/components/ui'

const ROLES = [
  {
    icon: <Palette size={19} />,
    tint: 'bg-azy-red-soft text-azy-red',
    name: 'Artists',
    desc: 'Painters, poets, sculptors, photographers & more.',
    role: 'artist',
  },
  {
    icon: <Building2 size={19} />,
    tint: 'bg-azy-green-soft text-azy-green',
    name: 'Creative Spaces',
    desc: 'Galleries, studios, rehearsal rooms & venues.',
    role: 'space',
  },
  {
    icon: <Users size={19} />,
    tint: 'bg-azy-ochre-soft text-azy-ochre',
    name: 'Collectives',
    desc: 'Art clubs, writing groups & creative movements.',
    role: 'collective',
  },
  {
    icon: <Heart size={19} />,
    tint: 'bg-paper-deep text-ink-muted',
    name: 'Enthusiasts',
    desc: 'Fans, collectors & supporters of the arts.',
    role: 'enthusiast',
  },
]

export default function RolesSection() {
  return (
    <section className="mx-auto w-full max-w-5xl px-7 py-16 md:px-10">
      <Reveal className="mb-10 text-center">
        <div className="mb-3 flex items-center justify-center gap-2">
          <span className="h-px w-6 bg-azy-red opacity-50" />
          <span className="azy-eyebrow text-azy-red">Who is it for?</span>
          <span className="h-px w-6 bg-azy-red opacity-50" />
        </div>
        <h2 className="font-display text-[26px] font-semibold tracking-tight text-ink md:text-4xl">
          Join as who you are.
        </h2>
      </Reveal>

      <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
        {ROLES.map((role, i) => (
          <Reveal key={role.role} delay={i * 0.07}>
            <Link
              // NOTE: the register page lives at /auth/register, not /register.
              href={`/auth/register?role=${role.role}`}
              className="group flex h-full flex-col rounded-2xl border border-line bg-paper p-5
                transition-all duration-200 hover:-translate-y-1 hover:border-line-strong
                hover:shadow-[var(--shadow-lift)]"
            >
              <div className={`mb-3 flex h-10 w-10 items-center justify-center rounded-xl
                ${role.tint} transition-transform duration-200 group-hover:scale-110`}>
                {role.icon}
              </div>
              <div className="mb-1 text-[13px] font-medium text-ink">{role.name}</div>
              <div className="text-[11.5px] leading-relaxed text-ink-faint">{role.desc}</div>
            </Link>
          </Reveal>
        ))}
      </div>
    </section>
  )
}
