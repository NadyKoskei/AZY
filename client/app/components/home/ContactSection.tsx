'use client'

import { Mail, Phone, Camera } from 'lucide-react'

const CONTACTS = [
  { icon: <Mail size={16} />, label: 'Email', value: 'hello@azyplatform.com' },
  { icon: <Phone size={16} />, label: 'Phone / WhatsApp', value: '0700 000 000' },
  { icon: <Camera size={16} />, label: 'Press Inquiries', value: 'press@azyplatform.com' },
]

export default function ContactSection() {
  return (
    <section className="w-full px-7 py-8 md:px-10">
      <div className="mb-2.5 text-center text-[11px] md:text-xs font-medium uppercase tracking-[0.1em] text-[var(--azy-red)]">
        Get in touch
      </div>
      <h2 className="font-display mb-1.5 text-center text-2xl md:text-3xl font-semibold text-[var(--text-primary)]">
        Questions about the platform?
      </h2>
      <p className="text-center text-[13px] md:text-base text-[var(--text-secondary)]">
        Reach out — we&rsquo;re building this for the community, with the community.
      </p>

      <div className="mt-5 grid grid-cols-1 md:grid-cols-3 gap-2.5">
        {CONTACTS.map((contact) => (
          <div
            key={contact.label}
            className="flex items-center gap-2.5 rounded-lg border border-[var(--border-subtle)] px-3.5 py-3"
          >
            <span className="text-[var(--azy-red)]">{contact.icon}</span>
            <div>
              <div className="text-[11px] text-[var(--text-muted)]">{contact.label}</div>
              <div className="text-xs font-medium text-[var(--text-primary)]">{contact.value}</div>
            </div>
          </div>
        ))}
      </div>
    </section>
  )
}