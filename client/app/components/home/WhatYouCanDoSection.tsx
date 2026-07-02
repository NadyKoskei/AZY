'use client'

import { Palette, MessageCircle, Tag, CalendarDays, Map } from 'lucide-react'

const PILLARS = [
  {
    icon: <Palette size={17} />,
    iconStyle: 'bg-[var(--surface-red-tint)] text-[var(--azy-red)]',
    name: 'Showcase',
    tags: ['Portfolios', 'Canverses', 'Profiles'],
    desc: 'Build a portfolio and share your work to the Canverses visual feed, where every creative on the platform can discover it.',
  },
  {
    icon: <MessageCircle size={17} />,
    iconStyle: 'bg-[var(--surface-green-tint)] text-[var(--azy-green)]',
    name: 'Converse',
    tags: ['Posts', 'Replies', 'Likes'],
    desc: 'A public, Twitter-style feed where artists, collectives and enthusiasts discuss art and engage with Kenya\u2019s creative scene.',
  },
  {
    icon: <Tag size={17} />,
    iconStyle: 'bg-[#FBF3DC] text-[#8B6510]',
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
]

export default function WhatYouCanDoSection() {
  return (
    <section className="px-7 py-11">
      <div className="mb-2.5 text-[11px] font-medium uppercase tracking-[0.1em] text-[var(--azy-red)]">
        What you can do
      </div>
      <h2 className="font-display mb-2.5 text-2xl font-semibold text-[var(--text-primary)]">
        One platform, every part of being a creative.
      </h2>
      <p className="mb-7 max-w-lg text-sm leading-relaxed text-[var(--text-secondary)]">
        From your first portfolio upload to your first sale — AZY is built around how
        Kenyan creatives actually work, connect, and get discovered.
      </p>

      <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-3">
        {PILLARS.map((pillar) => (
          <div
            key={pillar.name}
            className="flex flex-col gap-3 rounded-xl border border-[var(--border-subtle)] p-5 hover:border-[var(--azy-red)] transition-colors"
          >
            <div className="flex items-center gap-2.5">
              <div className={`flex h-9 w-9 items-center justify-center rounded-lg ${pillar.iconStyle}`}>
                {pillar.icon}
              </div>
              <div className="text-sm font-medium text-[var(--text-primary)]">{pillar.name}</div>
            </div>

            <div className="flex flex-wrap gap-1.5">
              {pillar.tags.map((tag) => (
                <span
                  key={tag}
                  className="rounded-full bg-[#F4F0EA] px-1.5 py-0.5 text-[10px] text-[var(--text-secondary)]"
                >
                  {tag}
                </span>
              ))}
            </div>

            <p className="text-xs leading-relaxed text-[var(--text-secondary)]">{pillar.desc}</p>
          </div>
        ))}
      </div>
    </section>
  )
}
