'use client'

import Link from 'next/link'
import { Palette, Building2, Users, Heart } from 'lucide-react'

const ROLES = [
  {
    icon: <Palette size={18} />,
    iconColor: 'text-(--azy-red)',
    name: 'Artists',
    desc: 'Painters, poets, sculptors, photographers & more.',
    role: 'artist',
  },
  {
    icon: <Building2 size={18} />,
    iconColor: 'text-(--azy-green)',
    name: 'Creative Spaces',
    desc: 'Galleries, studios, rehearsal rooms & venues.',
    role: 'space',
  },
  {
    icon: <Users size={18} />,
    iconColor: 'text-[#8B6510]',
    name: 'Collectives',
    desc: 'Art clubs, writing groups & creative movements.',
    role: 'collective',
  },
  {
    icon: <Heart size={18} />,
    iconColor: 'text-[#4B3BAA]',
    name: 'Enthusiasts',
    desc: 'Fans, collectors & supporters of the arts.',
    role: 'enthusiast',
  },
]

export default function RolesSection() {
  return (
    <section className="w-full px-7 py-11 md:px-10">
      <div className="mb-2.5 text-center text-[11px] md:text-xs font-medium uppercase tracking-widest text-(--azy-red)">
        Who is it for?
      </div>
      <h2 className="font-display mb-5 text-center text-2xl md:text-3xl font-semibold text-(--text-primary)">
        Join as who you are.
      </h2>

      <div className="grid grid-cols-2 md:grid-cols-4 gap-2">
        {ROLES.map((role) => (
          <Link
            key={role.role}
            href={`/register?role=${role.role}`}
            className="cursor-pointer rounded-lg border border-(--border-subtle) p-3.5 transition-colors hover:border-(--azy-red)"
          >
            <div className={`mb-1.5 ${role.iconColor}`}>{role.icon}</div>
            <div className="mb-0.5 text-xs font-medium text-(--text-primary)">{role.name}</div>
            <div className="text-[11px] leading-relaxed text-(--text-muted)">{role.desc}</div>
          </Link>
        ))}
      </div>
    </section>
  )
}