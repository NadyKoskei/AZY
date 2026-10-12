// app/components/home/ContactSection.tsx
//
// NOTE FOR YOU: replace these three placeholder contact details with real ones
// before you submit — especially the phone number, which is currently zeroes.

'use client'

import { Camera, Mail, Phone } from 'lucide-react'
import { Reveal } from '@/app/components/ui'

const CONTACTS = [
  { icon: <Mail size={15} />, label: 'Email', value: 'hello@azyplatform.com' },
  { icon: <Phone size={15} />, label: 'Phone / WhatsApp', value: '0700 000 000' },
  { icon: <Camera size={15} />, label: 'Press enquiries', value: 'press@azyplatform.com' },
]

export default function ContactSection() {
  return (
    <section className="mx-auto w-full max-w-5xl px-7 py-16 md:px-10">
      <Reveal className="mb-8 text-center">
        <div className="mb-3 flex items-center justify-center gap-2">
          <span className="h-px w-6 bg-azy-red opacity-50" />
          <span className="azy-eyebrow text-azy-red">Get in touch</span>
          <span className="h-px w-6 bg-azy-red opacity-50" />
        </div>
        <h2 className="font-display mb-2.5 text-[26px] font-semibold tracking-tight text-ink md:text-4xl">
          Questions about the platform?
        </h2>
        <p className="text-[14.5px] text-ink-muted md:text-base">
          Reach out — we&rsquo;re building this for the community, with the community.
        </p>
      </Reveal>

      <div className="grid grid-cols-1 gap-3 md:grid-cols-3">
        {CONTACTS.map((contact, i) => (
          <Reveal key={contact.label} delay={i * 0.07}>
            <div className="flex h-full items-center gap-3 rounded-2xl border border-line
              bg-paper px-4 py-3.5 transition-colors hover:border-line-strong">
              <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl
                bg-azy-red-soft text-azy-red">
                {contact.icon}
              </span>
              <div className="min-w-0">
                <div className="text-[11px] text-ink-faint">{contact.label}</div>
                <div className="truncate text-[12.5px] font-medium text-ink">{contact.value}</div>
              </div>
            </div>
          </Reveal>
        ))}
      </div>
    </section>
  )
}
