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
import { AnimatePresence, motion } from 'motion/react'
import {
  BookOpen, Building2, Calendar, Home, Image as ImageIcon,
  MapPin, MessageSquare, Shield, ShoppingBag, Upload, Users, X,
} from 'lucide-react'
import { useSession } from '@/lib/useSession'
import { EASE_OUT } from '@/app/components/ui'

// Grouped so a nine-item list reads as three short ones. Purely visual —
// every entry is still available to every role.
const GROUPS = [
  {
    label: 'Feed',
    links: [
      { href: '/dashboard', label: 'Dashboard', icon: Home },
      { href: '/converse', label: 'Converse', icon: MessageSquare },   // FR-15
      { href: '/canverses', label: 'Canverses', icon: ImageIcon },     // FR-16
    ],
  },
  {
    label: 'Explore',
    links: [
      { href: '/marketplace', label: 'Marketplace', icon: ShoppingBag }, // FR-17..19
      { href: '/discover', label: 'Discover', icon: BookOpen },          // FR-20
      { href: '/events', label: 'Events', icon: Calendar },              // FR-09
    ],
  },
  {
    label: 'Places & people',
    links: [
      { href: '/collectives', label: 'Collectives', icon: Users },  // FR-06
      { href: '/spaces', label: 'Spaces', icon: Building2 },        // FR-08
      { href: '/spaces/map', label: 'Map', icon: MapPin },          // FR-11
    ],
  },
]

export default function Sidebar({ open, onClose }: { open: boolean; onClose: () => void }) {
  const pathname = usePathname()
  const { user } = useSession()

  // Exact match, except /spaces which must not light up on /spaces/map.
  const isActive = (href: string) =>
    href === '/spaces'
      ? pathname === '/spaces'
      : pathname === href || pathname.startsWith(`${href}/`)

  return (
    <>
      {/* Dim the page behind the drawer on mobile only. */}
      <AnimatePresence>
        {open && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
            className="fixed inset-0 z-30 bg-ink/40 backdrop-blur-[2px] lg:hidden"
          />
        )}
      </AnimatePresence>

      <aside
        className={`fixed left-0 top-14 z-40 h-[calc(100vh-3.5rem)] w-56 overflow-y-auto border-r
          border-line bg-paper-warm px-3 py-4 transition-transform duration-300
          lg:translate-x-0
          ${open ? 'translate-x-0' : '-translate-x-full'}`}
        style={{ transitionTimingFunction: 'cubic-bezier(0.22, 1, 0.36, 1)' }}
      >
        <button onClick={onClose} aria-label="Close menu"
          className="mb-2 ml-auto block rounded-lg p-1 text-ink-faint transition-colors
            hover:bg-paper-deep hover:text-ink lg:hidden">
          <X size={17} />
        </button>

        <nav className="flex flex-col gap-5">
          {GROUPS.map((group) => (
            <div key={group.label}>
              <p className="azy-eyebrow mb-1.5 px-3 text-[9.5px] text-ink-faint">
                {group.label}
              </p>

              <div className="flex flex-col gap-0.5">
                {group.links.map(({ href, label, icon: Icon }) => {
                  const active = isActive(href)

                  return (
                    <Link
                      key={href}
                      href={href}
                      onClick={onClose} // close the drawer after navigating on mobile
                      aria-current={active ? 'page' : undefined}
                      className={`relative flex items-center gap-2.5 rounded-xl px-3 py-2
                        text-[13px] transition-colors
                        ${active
                          ? 'font-medium text-azy-red-dark'
                          : 'text-ink-muted hover:bg-paper-deep hover:text-ink'}`}
                    >
                      {/* One shared layoutId means Motion slides this highlight
                          from the old link to the new one on navigation,
                          instead of one fading out while another fades in. */}
                      {active && (
                        <motion.span
                          layoutId="azy-nav-active"
                          transition={{ duration: 0.28, ease: EASE_OUT }}
                          className="absolute inset-0 rounded-xl bg-azy-red-soft"
                        />
                      )}
                      <Icon size={15} strokeWidth={1.75} className="relative shrink-0" />
                      <span className="relative">{label}</span>
                    </Link>
                  )
                })}
              </div>
            </div>
          ))}

          {/* Shortcut to the upload library on your own profile. Pulled out of
              the groups because it is an action, not a destination. */}
          {user?.id && (
            <Link
              href={`/profile/${user.id}?tab=upload`}
              onClick={onClose}
              className="flex items-center gap-2.5 rounded-xl border border-dashed border-line
                px-3 py-2 text-[13px] text-ink-muted transition-colors
                hover:border-azy-green hover:bg-azy-green-soft hover:text-azy-green"
            >
              <Upload size={15} strokeWidth={1.75} /> Upload media
            </Link>
          )}

          {/* The only role-conditional link in the whole app (FR-12).
              proxy.ts also blocks /admin server-side, so hiding it here is
              cosmetic — the real gate is the route guard plus checkRole(). */}
          {user?.role === 'admin' && (
            <Link
              href="/admin"
              onClick={onClose}
              className={`flex items-center gap-2.5 rounded-xl border border-line px-3 py-2
                text-[13px] transition-colors
                ${pathname.startsWith('/admin')
                  ? 'bg-azy-green-soft font-medium text-azy-green'
                  : 'text-ink-muted hover:bg-paper-deep hover:text-ink'}`}
            >
              <Shield size={15} strokeWidth={1.75} /> Admin
            </Link>
          )}
        </nav>

        <p className="mt-7 border-t border-line-faint pt-3 text-[10px] leading-relaxed text-ink-faint">
          Every role sees the same pages. What differs is what you can post.
        </p>
      </aside>
    </>
  )
}
