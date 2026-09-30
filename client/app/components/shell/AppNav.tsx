// app/components/shell/AppNav.tsx
// The top bar of the signed-in shell: brand, global search (FR-13),
// notification bell (FR-10), and the account menu.

'use client'

import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { useEffect, useRef, useState } from 'react'
import { Bell, LogOut, Menu, Search, User as UserIcon } from 'lucide-react'
import { auth, notifications as notificationsApi } from '@/lib/api'
import { useSession, clearSessionCache } from '@/lib/useSession'
import { Avatar, RoleBadge } from '@/app/components/ui'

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
      border-[var(--border-subtle)] bg-[var(--surface-base)] px-4 md:px-6">

      {/* Hamburger: only on small screens, where the sidebar is a drawer (NFR-06) */}
      <button onClick={onOpenSidebar} aria-label="Open menu"
        className="text-[var(--text-secondary)] lg:hidden">
        <Menu size={19} />
      </button>

      <Link href="/dashboard" className="font-display text-lg font-semibold text-[var(--text-primary)]">
        A<span className="text-[var(--azy-red)]">Z</span>Y
      </Link>

      {/* FR-13 — one box searches artists, collectives, spaces, events,
          marketplace and converse. */}
      <form onSubmit={handleSearch} className="ml-auto flex max-w-xs flex-1 items-center gap-2
        rounded-lg border border-[var(--border-subtle)] px-2.5 py-1.5
        focus-within:border-[var(--azy-green)] sm:ml-4">
        <Search size={14} className="shrink-0 text-[var(--text-muted)]" />
        <input
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Search AZY…"
          className="w-full bg-transparent text-[13px] outline-none placeholder:text-[var(--text-muted)]"
        />
      </form>

      <Link href="/notifications" aria-label="Notifications"
        className="relative ml-auto text-[var(--text-secondary)] transition-colors
          hover:text-[var(--text-primary)] sm:ml-0">
        <Bell size={18} />
        {unread > 0 && (
          <span className="absolute -right-1.5 -top-1.5 flex h-4 min-w-4 items-center justify-center
            rounded-full bg-[var(--azy-red)] px-1 text-[9px] font-semibold text-white">
            {unread > 9 ? '9+' : unread}
          </span>
        )}
      </Link>

      {/* Account menu */}
      <div ref={menuRef} className="relative">
        <button onClick={() => setMenuOpen((v) => !v)} aria-label="Account menu">
          <Avatar name={user?.name} size={30} />
        </button>

        {menuOpen && (
          <div className="absolute right-0 top-10 w-52 overflow-hidden rounded-xl border
            border-[var(--border-subtle)] bg-[var(--surface-base)] py-1 shadow-lg">
            <div className="border-b border-[var(--border-faint)] px-3 py-2.5">
              <p className="truncate text-[13px] font-medium text-[var(--text-primary)]">{user?.name}</p>
              <p className="mb-1.5 truncate text-[11px] text-[var(--text-muted)]">{user?.email}</p>
              <RoleBadge role={user?.role} />
            </div>

            <Link href={`/profile/${user?.id}`} onClick={() => setMenuOpen(false)}
              className="flex items-center gap-2 px-3 py-2 text-[13px] text-[var(--text-secondary)]
                hover:bg-[var(--surface-cream)]">
              <UserIcon size={14} /> My profile
            </Link>

            <button onClick={handleLogout}
              className="flex w-full items-center gap-2 px-3 py-2 text-left text-[13px]
                text-[var(--azy-red)] hover:bg-[var(--surface-red-tint)]">
              <LogOut size={14} /> Log out
            </button>
          </div>
        )}
      </div>
    </header>
  )
}
