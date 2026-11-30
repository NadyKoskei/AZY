// app/components/home/PublicNav.tsx
// The top bar on the public landing page.
//
// Note the links go to /auth/login and /auth/register, matching the route
// group in app/auth/. The in-app nav is a different component entirely
// (components/shell/AppNav.tsx).

'use client'

import Link from 'next/link'
import Image from 'next/image'
import { useEffect, useState } from 'react'
import { motion } from 'motion/react'

const NAV_LINKS = [
  { label: 'Discover', href: '/discover' },
  { label: 'Marketplace', href: '/marketplace' },
  { label: 'Spaces', href: '/spaces/map' },
  { label: 'Converse', href: '/converse' },
]

export default function PublicNav() {
  // The bar is transparent over the hero and gains a border + blur once the
  // page scrolls, so it separates from content only when it needs to.
  const [scrolled, setScrolled] = useState(false)

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 12)
    onScroll() // in case the page loads already scrolled
    window.addEventListener('scroll', onScroll, { passive: true })
    return () => window.removeEventListener('scroll', onScroll)
  }, [])

  return (
    <motion.nav
      initial={{ y: -16, opacity: 0 }}
      animate={{ y: 0, opacity: 1 }}
      transition={{ duration: 0.5, ease: [0.22, 1, 0.36, 1] }}
      className={`sticky top-0 z-40 flex h-16 w-full items-center justify-between
        px-7 transition-all duration-300 md:px-10
        ${scrolled
          ? 'border-b border-line bg-paper/80 backdrop-blur-xl'
          : 'border-b border-transparent bg-transparent'}`}
    >
      <Link href="/" className="flex items-center gap-2 font-display text-xl font-semibold tracking-tight text-ink">
        <Image
          src="/images/logowhite.png"
          alt=""
          width={34}
          height={35}
          className="h-8 w-8 rounded-md object-cover"
        />
        AZY
      </Link>

      {/* The section links are hidden on a phone: these pages all require a
          login anyway, so on a small screen the two auth buttons are what
          matter and crowding them is worse than dropping the rest. */}
      <div className="hidden items-center gap-1 md:flex">
        {NAV_LINKS.map((link) => (
          <Link
            key={link.href}
            href={link.href}
            className="rounded-lg px-3 py-1.5 text-[13px] text-ink-muted
              transition-colors hover:bg-paper-deep hover:text-ink"
          >
            {link.label}
          </Link>
        ))}
      </div>

      <div className="flex items-center gap-2">
        <Link
          href="/auth/login"
          className="rounded-lg px-3 py-1.5 text-[13px] text-ink-muted
            transition-colors hover:text-ink"
        >
          Log in
        </Link>
        <Link
          href="/auth/register"
          className="rounded-lg bg-azy-red px-4 py-2 text-[13px] font-medium text-white
            shadow-[var(--shadow-soft)] transition-all duration-200
            hover:bg-azy-red-dark hover:shadow-[var(--shadow-lift)] active:scale-[0.97]"
        >
          Join now
        </Link>
      </div>
    </motion.nav>
  )
}
