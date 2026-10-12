// app/components/home/Footer.tsx
// The foot of the public landing page.

'use client'

import Link from 'next/link'

const FOOTER_LINKS = [
  { label: 'Discover', href: '/discover' },
  { label: 'Marketplace', href: '/marketplace' },
  { label: 'Spaces', href: '/spaces/map' },
]

export default function Footer() {
  return (
    <footer className="w-full border-t border-line px-7 py-10 md:px-10">
      <div className="mx-auto flex max-w-5xl flex-col items-center gap-5
        sm:flex-row sm:justify-between">
        <div className="text-center sm:text-left">
          <div className="font-display text-lg font-semibold tracking-tight text-ink">
            A<span className="text-azy-red">Z</span>Y
          </div>
          <div className="mt-0.5 text-[11px] text-ink-faint">Nairobi · Kenya</div>
        </div>

        <div className="flex flex-wrap justify-center gap-5">
          {FOOTER_LINKS.map((link) => (
            <Link
              key={link.href}
              href={link.href}
              className="text-[12px] text-ink-faint transition-colors hover:text-ink"
            >
              {link.label}
            </Link>
          ))}
        </div>

        <div className="text-[11px] text-ink-faint">© 2026 AZY Platform</div>
      </div>
    </footer>
  )
}
