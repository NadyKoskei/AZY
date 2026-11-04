'use client'

import Image from 'next/image'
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
    image: '/images/visual.png',
    types: ['Painting', 'Sculpture', 'Photography'],
    desc: 'Artists who express through sight — creating work you can see, touch, and hang on a wall or stand before in a gallery.',
  },
  {
    icon: <BookOpen size={17} />,
    iconStyle: 'bg-azy-ochre-soft text-azy-ochre',
    name: 'Literary arts',
    image: '/images/literary.png',
    types: ['Poetry', 'Fiction', 'Creative writing'],
    desc: 'Artists who wield words — crafting narratives, verses, and stories that live on the page or echo from a stage.',
  },
  {
    icon: <Mic size={17} />,
    iconStyle: 'bg-azy-green-soft text-azy-green',
    name: 'Performative arts',
    image: '/images/performative.png',
    types: ['Music', 'Dance', 'Theatre'],
    desc: 'Artists who create through presence — using their body, voice, and movement to tell stories and stir emotion in real time.',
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

            <div className="flex flex-nowrap gap-1.5">
              {d.types.map((type) => (
                <span
                  key={type}
                  className="whitespace-nowrap rounded-full bg-paper-deep px-2 py-0.5 text-[10px] text-ink-muted"
                >
                  {type}
                </span>
              ))}
            </div>

            <p className="text-[12.5px] leading-relaxed text-ink-muted">{d.desc}</p>

            <div className="azy-grain mt-auto flex min-h-[140px] items-center justify-center
              rounded-xl border border-line-faint bg-paper-warm p-3">
              <Image
                src={d.image}
                alt={`${d.name} illustration`}
                width={160}
                height={160}
                className="h-32 w-32 object-contain mix-blend-multiply"
              />
            </div>
          </div>
          </Reveal>
        ))}
      </div>
    </section>
  )
}