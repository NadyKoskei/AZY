// app/components/shell/AppNav.tsx
// The top bar of the signed-in shell: brand, global search (FR-13),
// notification bell (FR-10), and the account menu.

'use client'

import Link from 'next/link'
import Image from 'next/image'
import { useRouter } from 'next/navigation'
import { useEffect, useRef, useState } from 'react'
import { AnimatePresence, motion } from 'motion/react'
import { Bell, LogOut, Menu, Search, Upload, User as UserIcon } from 'lucide-react'
import { auth, notifications as notificationsApi } from '@/lib/api'
import { useSession, clearSessionCache } from '@/lib/useSession'
import { Avatar, EASE_OUT, RoleBadge } from '@/app/components/ui'

export default function AppNav({ onOpenSidebar }: { onOpenSidebar: () => void }) {
  const router = useRouter()
  const { user } = useSession()

  const [query, setQuery] = useState('')
  const [unread, setUnread] = useState(0)
  const [menuOpen, setMenuOpen] = useState(false)
  const menuRef = useRef<HTMLDivElement>(null)

  // Poll the unread count so the bell stays roughly current. 60s is a
  // deliberate compromise: real-time would need WebSockets, which are out of
  // scope, and anything more frequent is wasted requests.
  useEffect(() => {
    const load = () => notificationsApi.list().then((r) => setUnread(r.unreadCount)).catch(() => {})
    load()
    const id = setInterval(load, 60_000)
    return () => clearInterval(id)
  }, [])

  // Close the account dropdown when clicking anywhere else.
  useEffect(() => {
    const onClick = (e: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) setMenuOpen(false)
    }
    document.addEventListener('mousedown', onClick)
    return () => document.removeEventListener('mousedown', onClick)
  }, [])

  async function handleLogout() {
    await auth.logout().catch(() => {}) // clears the HttpOnly cookie server-side
    clearSessionCache() // so the next page doesn't reuse the old user
    router.push('/auth/login')
  }

  function handleSearch(e: React.FormEvent) {
    e.preventDefault()
    if (query.trim().length < 2) return
    router.push(`/search?q=${encodeURIComponent(query.trim())}`)
  }

  return (
    <header className="sticky top-0 z-30 flex h-14 items-center gap-3 border-b
      border-line bg-paper/85 px-4 backdrop-blur-xl md:px-6">

      {/* Hamburger: only on small screens, where the sidebar is a drawer (NFR-06) */}
      <button onClick={onOpenSidebar} aria-label="Open menu"
        className="rounded-lg p-1.5 text-ink-muted transition-colors
          hover:bg-paper-deep hover:text-ink lg:hidden">
        <Menu size={19} />
      </button>

      <Link href="/dashboard"
        className="flex items-center gap-2 font-display text-lg font-semibold tracking-tight text-ink">
        <Image
          src="/images/logowhite.png"
          alt=""
          width={32}
          height={33}
          className="h-7 w-7 rounded-md object-cover"
        />
        AZY
      </Link>

      {/* FR-13 — one box searches artists, collectives, spaces, events,
          marketplace and converse. */}
      <form onSubmit={handleSearch} className="ml-auto flex max-w-xs flex-1 items-center gap-2
        rounded-xl border border-line bg-paper-warm px-3 py-1.5 transition-all duration-200
        focus-within:border-azy-green focus-within:bg-paper
        focus-within:ring-4 focus-within:ring-azy-green/10 sm:ml-4">
        <Search size={14} className="shrink-0 text-ink-faint" />
        <input
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Search AZY…"
          className="w-full bg-transparent text-[13px] outline-none placeholder:text-ink-faint"
        />
      </form>

      <Link href="/notifications" aria-label={`Notifications${unread ? `, ${unread} unread` : ''}`}
        className="relative ml-auto rounded-lg p-1.5 text-ink-muted transition-colors
          hover:bg-paper-deep hover:text-ink sm:ml-0">
        <Bell size={18} />
        {/* The badge springs in when the count goes from zero, so a new
            notification is noticed without needing a sound. */}
        <AnimatePresence>
          {unread > 0 && (
            <motion.span
              initial={{ scale: 0 }}
              animate={{ scale: 1 }}
              exit={{ scale: 0 }}
              transition={{ duration: 0.3, ease: [0.34, 1.56, 0.64, 1] }}
              className="absolute right-0 top-0 flex h-4 min-w-4 items-center justify-center
                rounded-full bg-azy-red px-1 text-[9px] font-semibold text-white
                ring-2 ring-paper"
            >
              {unread > 9 ? '9+' : unread}
            </motion.span>
          )}
        </AnimatePresence>
      </Link>

      {/* Account menu */}
      <div ref={menuRef} className="relative">
        <button onClick={() => setMenuOpen((v) => !v)} aria-label="Account menu"
          aria-expanded={menuOpen}
          className="block rounded-full transition-transform active:scale-95">
          <Avatar name={user?.name} size={30} ring />
        </button>

        <AnimatePresence>
          {menuOpen && (
            <motion.div
              initial={{ opacity: 0, y: -6, scale: 0.96 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: -4, scale: 0.98 }}
              transition={{ duration: 0.18, ease: EASE_OUT }}
              className="absolute right-0 top-11 w-56 overflow-hidden rounded-2xl border
                border-line bg-paper py-1 shadow-[var(--shadow-float)]"
            >
              <div className="border-b border-line-faint px-3.5 py-3">
                <p className="truncate text-[13px] font-medium text-ink">{user?.name}</p>
                <p className="mb-2 truncate text-[11px] text-ink-faint">{user?.email}</p>
                <RoleBadge role={user?.role} />
              </div>

              <Link href={`/profile/${user?.id}`} onClick={() => setMenuOpen(false)}
                className="flex items-center gap-2.5 px-3.5 py-2.5 text-[13px] text-ink-muted
                  transition-colors hover:bg-paper-warm hover:text-ink">
                <UserIcon size={14} /> My profile
              </Link>

              {/* Straight to the upload library. ?tab=upload is read by the
                  profile page so this opens on the right tab, rather than
                  dropping the user on Overview to find it themselves. */}
              <Link href={`/profile/${user?.id}?tab=upload`} onClick={() => setMenuOpen(false)}
                className="flex items-center gap-2.5 px-3.5 py-2.5 text-[13px] text-ink-muted
                  transition-colors hover:bg-paper-warm hover:text-ink">
                <Upload size={14} /> Upload media
              </Link>

              <button onClick={handleLogout}
                className="flex w-full items-center gap-2.5 border-t border-line-faint px-3.5
                  py-2.5 text-left text-[13px] text-azy-red transition-colors
                  hover:bg-azy-red-soft">
                <LogOut size={14} /> Log out
              </button>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </header>
  )
}
