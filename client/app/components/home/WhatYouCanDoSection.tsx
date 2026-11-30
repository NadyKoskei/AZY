'use client'

import { Palette, MessageCircle, Tag, CalendarDays, Map, Users } from 'lucide-react'
import { Reveal } from '@/app/components/ui'

const PILLARS = [
  {
    icon: <Palette size={17} />,
    iconStyle: 'bg-azy-red-soft text-azy-red',
    name: 'Showcase',
    tags: ['Uploads', 'Portfolios', 'Canverses'],
    desc: 'Upload photos and video to your profile, then publish them to your portfolio or the Canverses feed — where every creative on the platform can see them.',
  },
  {
    icon: <MessageCircle size={17} />,
    iconStyle: 'bg-azy-green-soft text-azy-green',
    name: 'Converse',
    tags: ['Posts', 'Replies', 'Likes'],
    desc: 'A public, Twitter-style feed where artists, collectives and enthusiasts discuss art and engage with Kenya\u2019s creative scene.',
  },
  {
    icon: <Tag size={17} />,
    iconStyle: 'bg-azy-ochre-soft text-azy-ochre',
    name: 'Sell',
    tags: ['Marketplace', 'Enquiries', 'Pricing'],
    desc: 'List artworks with descriptions, images and a price — buyers discover your work and reach out directly.',
  },
  {
    icon: <CalendarDays size={17} />,
    iconStyle: 'bg-[#E6F1FB] text-[#185FA5]',
    name: 'Events',
    tags: ['Exhibitions', 'Workshops', 'Notifications'],
    desc: 'Collectives and creative spaces post events — get notified when something new is happening near you.',
  },
  {
    icon: <Map size={17} />,
    iconStyle: 'bg-[#EEEDFE] text-[#534AB7]',
    name: 'Creative Map',
    tags: ['Galleries', 'Studios', 'Geolocation'],
    desc: 'An interactive map of creative spaces across Kenya — find a gallery, studio or venue near you.',
  },
  {
    icon: <Users size={17} />,
    iconStyle: 'bg-[#FCE8F3] text-[#993556]',
    name: 'Collectives',
    tags: ['Communities', 'Membership', 'Collaboration'],
    desc: 'Find your creative community, join a collective, and collaborate with artists who share your interests.',
  },
]

export default function WhatYouCanDoSection() {
  return (
    <section className="mx-auto w-full max-w-5xl px-7 py-16 md:px-10">
      <Reveal className="mb-10 text-center">
        <div className="mb-3 flex items-center justify-center gap-2">
          <span className="h-px w-6 bg-azy-red opacity-50" />
          <span className="azy-eyebrow text-azy-red">What you can do</span>
          <span className="h-px w-6 bg-azy-red opacity-50" />
        </div>
        <h2 className="font-display mb-3 text-[26px] font-semibold tracking-tight text-ink md:text-4xl">
          One platform, every part of being a creative.
        </h2>
        <p className="mx-auto max-w-lg text-[14.5px] leading-relaxed text-ink-muted md:text-base">
          From your first upload to your first sale — AZY is built around how
          Kenyan creatives actually work, connect, and get discovered.
        </p>
      </Reveal>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 md:grid-cols-3">
        {PILLARS.map((pillar, i) => (
          <Reveal key={pillar.name} delay={i * 0.06}>
          <div
            className="flex h-full flex-col gap-3.5 rounded-2xl border border-line bg-paper p-6
              transition-all duration-200 hover:-translate-y-1 hover:border-line-strong
              hover:shadow-[var(--shadow-lift)]"
          >
            <div className="flex items-center gap-2.5">
              <div className={`flex h-9 w-9 items-center justify-center rounded-xl ${pillar.iconStyle}`}>
                {pillar.icon}
              </div>
              <div className="text-sm font-medium text-ink">{pillar.name}</div>
            </div>

            <div className="flex flex-wrap gap-1.5">
              {pillar.tags.map((tag) => (
                <span
                  key={tag}
                  className="rounded-full bg-paper-deep px-2 py-0.5 text-[10px] text-ink-muted"
                >
                  {tag}
                </span>
              ))}
            </div>

            <p className="text-[12.5px] leading-relaxed text-ink-muted">{pillar.desc}</p>
          </div>
          </Reveal>
        ))}
      </div>
    </section>
  )
}
