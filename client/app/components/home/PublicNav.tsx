'use client'

import Link from 'next/link';

const NAV_LINKS = [  
  { label: 'Discover', href: '/discover' },
  { label: 'Marketplace', href: '/marketplace' },
  { label: 'Spaces', href: '/spaces/map' },
  { label: 'Converse', href: '/converse' },

]

export default function PublicNav() {
  return (
    <nav className="sticky top-0 z-10 flex w-full h-14 items-center justify-between border-b border-[var(--border-subtle)] bg-[var(--surface-base)] px-7 md:px-10">
      <Link href="/" className="font-display text-lg font-semibold text-[var(--text-primary)]">
        A<span className="text-[var(--azy-red)]">Z</span>Y
      </Link>

      <div className="flex items-center gap-5">
        {NAV_LINKS.map((link) => (
          <Link
            key={link.href}
            href={link.href}
            className="text-[13px] text-[var(--text-secondary)] hover:text-[var(--text-primary)] transition-colors"
          >
            {link.label}
          </Link>
        ))}
        <Link
          href="/auth/login"
          className="text-[13px] text-[var(--text-secondary)] hover:text-[var(--text-primary)] transition-colors"
        >
          Log in
        </Link>
        <Link
          href="/auth/register"
          className="rounded-md bg-[var(--azy-red)] px-3.5 py-1.5 text-xs font-medium text-white hover:bg-[var(--azy-red-dark)] transition-colors"
        >
          Join now
        </Link>
      </div>
    </nav>
  )
}