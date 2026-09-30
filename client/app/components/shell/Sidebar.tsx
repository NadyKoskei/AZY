// app/components/shell/Sidebar.tsx
// The navigation for the signed-in shell.
//
// THE CENTRAL POINT OF SRS 2.2: this list is IDENTICAL for every role. An
// Enthusiast sees the same Marketplace link as an Artist. The only conditional
// entry is Admin, which is a genuinely separate moderation surface (FR-12).
// What a role can *do* inside each page is decided per-action, not here.

'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'
import {
  BookOpen, Building2, Calendar, Home, Image as ImageIcon,
  MapPin, MessageSquare, Shield, ShoppingBag, Users, X,
} from 'lucide-react'
import { useSession } from '@/lib/useSession'

const LINKS = [
  { href: '/dashboard', label: 'Dashboard', icon: Home },
  { href: '/converse', label: 'Converse', icon: MessageSquare },   // FR-15
  { href: '/canverses', label: 'Canverses', icon: ImageIcon },     // FR-16
  { href: '/marketplace', label: 'Marketplace', icon: ShoppingBag }, // FR-17..19
  { href: '/discover', label: 'Discover', icon: BookOpen },        // FR-20
  { href: '/collectives', label: 'Collectives', icon: Users },     // FR-06
  { href: '/spaces', label: 'Spaces', icon: Building2 },           // FR-08
  { href: '/spaces/map', label: 'Map', icon: MapPin },             // FR-11
  { href: '/events', label: 'Events', icon: Calendar },            // FR-09
]

export default function Sidebar({ open, onClose }: { open: boolean; onClose: () => void }) {
  const pathname = usePathname()
  const { user } = useSession()

  return (
    <>
      {/* Dim the page behind the drawer on mobile only. */}
      {open && (
        <div onClick={onClose} className="fixed inset-0 z-30 bg-[rgba(26,24,22,0.4)] lg:hidden" />
      )}

      <aside
        className={`fixed left-0 top-14 z-40 h-[calc(100vh-3.5rem)] w-56 overflow-y-auto border-r
          border-[var(--border-subtle)] bg-[var(--surface-cream)] px-3 py-4 transition-transform
          lg:translate-x-0
          ${open ? 'translate-x-0' : '-translate-x-full'}`}
      >
        <button onClick={onClose} aria-label="Close menu"
          className="mb-2 ml-auto block text-[var(--text-muted)] lg:hidden">
          <X size={17} />
        </button>

        <nav className="flex flex-col gap-0.5">
          {LINKS.map(({ href, label, icon: Icon }) => {
            // Exact match, except /spaces which must not light up on /spaces/map.
            const active = href === '/spaces'
              ? pathname === '/spaces'
              : pathname === href || pathname.startsWith(`${href}/`)

            return (
              <Link
                key={href}
                href={href}
                onClick={onClose} // close the drawer after navigating on mobile
                className={`flex items-center gap-2.5 rounded-lg px-3 py-2 text-[13px] transition-colors
                  ${active
                    ? 'bg-[var(--surface-red-tint)] font-medium text-[var(--azy-red-dark)]'
                    : 'text-[var(--text-secondary)] hover:bg-[rgba(26,24,22,0.04)]'}`}
              >
                <Icon size={15} strokeWidth={1.75} /> {label}
              </Link>
            )
          })}

          {/* The only role-conditional link in the whole app (FR-12).
              proxy.ts also blocks /admin server-side, so hiding it here is
              cosmetic — the real gate is the route guard plus checkRole(). */}
          {user?.role === 'admin' && (
            <Link
              href="/admin"
              onClick={onClose}
              className={`mt-2 flex items-center gap-2.5 rounded-lg border border-[var(--border-subtle)]
                px-3 py-2 text-[13px] transition-colors
                ${pathname.startsWith('/admin')
                  ? 'bg-[var(--surface-green-tint)] font-medium text-[var(--azy-green)]'
                  : 'text-[var(--text-secondary)] hover:bg-[rgba(26,24,22,0.04)]'}`}
            >
              <Shield size={15} strokeWidth={1.75} /> Admin
            </Link>
          )}
        </nav>

        <p className="mt-6 border-t border-[var(--border-faint)] pt-3 text-[10px] leading-relaxed
          text-[var(--text-muted)]">
          Every role sees the same pages. What differs is what you can post.
        </p>
      </aside>
    </>
  )
}
