'use client'

import Link from 'next/link'

const FOOTER_LINKS = [
  { label: 'About', href: '/about' },
  { label: 'Privacy', href: '/privacy' },
  { label: 'Terms', href: '/terms' },
]

export default function Footer() {
  return (
    <footer className="flex w-full flex-wrap items-center justify-center gap-4 border-t border-[var(--border-subtle)] px-7 py-5 md:px-10">
      <div className="font-display text-sm font-semibold text-[var(--text-primary)]">
        A<span className="text-[var(--azy-red)]">Z</span>Y
      </div>

      <div className="text-[11px] text-[var(--text-muted)]">Nairobi · Kenya</div>

      <div className="flex gap-4">
        {FOOTER_LINKS.map((link) => (
          <Link
            key={link.href}
            href={link.href}
            className="cursor-pointer text-[11px] text-[var(--text-muted)] hover:text-[var(--text-primary)] transition-colors"
          >
            {link.label}
          </Link>
        ))}
      </div>

      <div className="text-[11px] text-[var(--text-muted)]">© 2026 AZY Platform</div>
    </footer>
  )
}
