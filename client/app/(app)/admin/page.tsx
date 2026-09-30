// app/(app)/admin/page.tsx  ->  /admin
// FR-12 / UC-10 — the moderation panel. THE ONLY ROLE-RESTRICTED PAGE.
//
// Everything else on AZY is visible to every role and differs only in what you
// can post (SRS 2.2). This page is the documented exception.
//
// IT IS GUARDED IN THREE PLACES, and all three matter:
//   1. Sidebar.tsx ....... hides the link unless role === 'admin'. Cosmetic.
//   2. proxy.ts .......... redirects non-admins away before the page renders.
//      Stops the HTML being served, but reads the JWT without verifying its
//      signature — so it is a routing decision, not a security boundary.
//   3. adminRoutes.js .... router.use(checkRole('admin')) on the whole router.
//      THIS is the real gate: it verifies the signed token server-side. Even if
//      someone bypassed 1 and 2, every request on this page would return 403.
//
// The belt-and-braces check below covers the case where a non-admin somehow
// reaches this component — it renders a refusal instead of a broken page.

'use client'

import Link from 'next/link'
import { useCallback, useEffect, useState } from 'react'
import {
  Ban, Check, Flag, Search, Shield, Trash2, Users,
} from 'lucide-react'
import { admin as adminApi, apiError, type FlaggedItem } from '@/lib/api'
import { useSession } from '@/lib/useSession'
import {
  Avatar, Badge, Button, Card, EmptyState, ErrorNote, ImageBox, PageHeader,
  RoleBadge, Spinner, SuccessNote,
} from '@/app/components/ui'
import { ROLE_LABELS, type UserRole } from '@/types'

interface AdminUser {
  _id: string
  name: string
  email: string
  role: UserRole
  isSuspended: boolean
  createdAt: string
}

type Tab = 'overview' | 'users' | 'flagged'

export default function AdminPage() {
  const { user, loading: sessionLoading } = useSession()

  const [tab, setTab] = useState<Tab>('overview')
  const [stats, setStats] = useState<{
    totals: Record<string, number>
    usersByRole: Record<string, number>
  } | null>(null)
  const [users, setUsers] = useState<AdminUser[]>([])
  const [flagged, setFlagged] = useState<FlaggedItem[]>([])
  const [query, setQuery] = useState('')
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [notice, setNotice] = useState<string | null>(null)

  const isAdmin = user?.role === 'admin'

  // Load whichever tab is showing. Splitting the fetches per tab keeps the
  // first paint fast — the overview doesn't need the flagged queue.
  const load = useCallback(async () => {
    if (!isAdmin) return
    setLoading(true)
    setError(null)
    try {
      if (tab === 'overview') {
        setStats(await adminApi.stats())
      } else if (tab === 'users') {
        const r = await adminApi.users(query.trim() || undefined)
        setUsers(r.users)
      } else {
        const r = await adminApi.flagged()
        setFlagged(r.flagged)
      }
    } catch (err) {
      setError(apiError(err))
    } finally {
      setLoading(false)
    }
  }, [tab, query, isAdmin])

  // Debounced because the users tab re-runs this on every keystroke.
  useEffect(() => {
    const timer = setTimeout(load, 300)
    return () => clearTimeout(timer)
  }, [load])

  // --- Moderation actions -------------------------------------------------

  async function handleSuspend(u: AdminUser) {
    // Suspending is reversible and keeps their content; prefer it to deleting.
    try {
      const r = await adminApi.toggleSuspend(u._id)
      setUsers((prev) => prev.map((x) =>
        x._id === u._id ? { ...x, isSuspended: r.user.isSuspended } : x))
      setNotice(r.user.isSuspended ? `${u.name} suspended.` : `${u.name} reinstated.`)
    } catch (err) {
      setError(apiError(err))
    }
  }

  async function handleDeleteUser(u: AdminUser) {
    // Deliberately a two-step confirmation: this cascades across ten
    // collections and cannot be undone.
    if (!confirm(
      `Delete ${u.name} (${u.email})?\n\n`
      + 'This also deletes their profile, portfolio, collectives, spaces, events, '
      + 'posts, artworks and listings. It cannot be undone.\n\n'
      + 'Consider suspending the account instead.'
    )) return

    try {
      await adminApi.removeUser(u._id)
      setUsers((prev) => prev.filter((x) => x._id !== u._id))
      setNotice(`${u.name} and all their content deleted.`)
    } catch (err) {
      setError(apiError(err))
    }
  }

  async function handleModerate(item: FlaggedItem, action: 'remove' | 'dismiss') {
    try {
      await adminApi.moderate({ kind: item.kind, id: item.id, action })
      // Either outcome takes the item out of the queue: "remove" deletes the
      // content, "dismiss" clears its flag.
      setFlagged((prev) => prev.filter((f) => !(f.kind === item.kind && f.id === item.id)))
      setNotice(action === 'remove' ? 'Content removed.' : 'Report dismissed.')
    } catch (err) {
      setError(apiError(err))
    }
  }

  // --- Access check ------------------------------------------------------
  if (sessionLoading) return <Spinner label="Checking permissions" />

  if (!isAdmin) {
    return (
      <EmptyState
        title="Admins only"
        hint="This is the one section of AZY that is restricted by role (FR-12). Every other page is shared."
        action={<Link href="/dashboard"><Button>Back to dashboard</Button></Link>}
      />
    )
  }

  return (
    <>
      <PageHeader
        eyebrow="Admin"
        title="Moderation"
        subtitle="Platform totals, account management, and the queue of content users have reported."
        accent="green"
      />

      <ErrorNote message={error} />
      <SuccessNote message={notice} onDone={() => setNotice(null)} />

      {/* --- Tabs ---------------------------------------------------------- */}
      <div className="mb-5 flex flex-wrap gap-1.5">
        {([
          { key: 'overview', label: 'Overview', icon: Shield },
          { key: 'users', label: 'Accounts', icon: Users },
          { key: 'flagged', label: 'Reports', icon: Flag },
        ] as const).map(({ key, label, icon: Icon }) => (
          <button
            key={key}
            onClick={() => setTab(key)}
            className={`flex items-center gap-1.5 rounded-full border px-3.5 py-1.5 text-[12px]
              transition-colors
              ${tab === key
                ? 'border-[var(--azy-green)] bg-[var(--surface-green-tint)] font-medium text-[var(--azy-green)]'
                : 'border-[var(--border-subtle)] text-[var(--text-secondary)] hover:border-[var(--text-muted)]'}`}
          >
            <Icon size={12} /> {label}
            {key === 'flagged' && flagged.length > 0 && (
              <span className="ml-0.5 rounded-full bg-[var(--azy-red)] px-1.5 text-[10px] text-white">
                {flagged.length}
              </span>
            )}
          </button>
        ))}
      </div>

      {loading ? (
        <Spinner />
      ) : tab === 'overview' ? (
        /* --- Overview: platform totals ---------------------------------- */
        <>
          <div className="mb-6 grid grid-cols-2 gap-3 sm:grid-cols-4">
            {stats && Object.entries(stats.totals).map(([label, value]) => (
              <Card key={label} className="p-3.5">
                <p className="font-display text-2xl font-semibold text-[var(--text-primary)]">
                  {value}
                </p>
                <p className="mt-0.5 text-[11px] capitalize text-[var(--text-muted)]">{label}</p>
              </Card>
            ))}
          </div>

          <h2 className="font-display mb-2.5 text-base font-semibold text-[var(--text-primary)]">
            Accounts by role
          </h2>

          <div className="flex flex-wrap gap-2">
            {stats && (Object.keys(ROLE_LABELS) as UserRole[]).map((role) => (
              <Card key={role} className="flex items-center gap-2.5 px-3.5 py-2.5">
                <RoleBadge role={role} />
                <span className="font-display text-lg font-semibold text-[var(--text-primary)]">
                  {stats.usersByRole[role] ?? 0}
                </span>
              </Card>
            ))}
          </div>
        </>
      ) : tab === 'users' ? (
        /* --- Accounts ---------------------------------------------------- */
        <>
          <div className="mb-4 flex items-center gap-2 rounded-lg border border-[var(--border-subtle)]
            px-3 py-2 focus-within:border-[var(--azy-green)]">
            <Search size={14} className="shrink-0 text-[var(--text-muted)]" />
            <input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search by name or email…"
              className="w-full bg-transparent text-[13px] outline-none
                placeholder:text-[var(--text-muted)]"
            />
          </div>

          {users.length === 0 ? (
            <EmptyState title="No accounts match that search" />
          ) : (
            <div className="flex flex-col gap-2">
              {users.map((u) => (
                <Card key={u._id} className="flex flex-wrap items-center gap-3 p-3">
                  <Avatar name={u.name} size={34} />

                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <Link href={`/profile/${u._id}`}
                        className="text-[13.5px] font-medium text-[var(--text-primary)] hover:underline">
                        {u.name}
                      </Link>
                      <RoleBadge role={u.role} />
                      {u.isSuspended && <Badge tone="red">Suspended</Badge>}
                      {/* Your own row: the API refuses to let an admin suspend
                          or delete themselves, so the buttons are hidden. */}
                      {u._id === user?.id && <Badge tone="green">You</Badge>}
                    </div>

                    <p className="mt-0.5 truncate text-[11.5px] text-[var(--text-muted)]">
                      {u.email} · joined{' '}
                      {new Date(u.createdAt).toLocaleDateString('en-KE', {
                        day: 'numeric', month: 'short', year: 'numeric',
                      })}
                    </p>
                  </div>

                  {u._id !== user?.id && (
                    <div className="flex gap-1.5">
                      <Button variant="ghost" onClick={() => handleSuspend(u)}>
                        {u.isSuspended ? <><Check size={12} /> Reinstate</> : <><Ban size={12} /> Suspend</>}
                      </Button>
                      <Button variant="danger" onClick={() => handleDeleteUser(u)}>
                        <Trash2 size={12} />
                      </Button>
                    </div>
                  )}
                </Card>
              ))}
            </div>
          )}

          <p className="mt-4 text-[11px] leading-relaxed text-[var(--text-muted)]">
            Suspending is reversible and keeps the account&apos;s content. Deleting
            removes the account and everything it authored, permanently — prefer
            suspension unless removal is genuinely required.
          </p>
        </>
      ) : (
        /* --- Reports queue ---------------------------------------------- */
        <>
          {flagged.length === 0 ? (
            <EmptyState
              title="Nothing reported"
              hint="Content flagged from Converse, Canverses or the Marketplace appears here for review."
            />
          ) : (
            <div className="flex flex-col gap-2">
              {flagged.map((item) => (
                <Card key={`${item.kind}-${item.id}`} className="p-3.5">
                  <div className="mb-2 flex flex-wrap items-center gap-1.5">
                    {/* Which section the report came from — the API normalises
                        three collections into one list for exactly this. */}
                    <Badge tone={item.kind === 'listing' ? 'gold' : 'red'}>
                      {item.kind === 'converse' ? 'Converse post'
                        : item.kind === 'canverse' ? 'Canverses artwork'
                          : 'Marketplace listing'}
                    </Badge>
                  </div>

                  <div className="flex flex-col gap-3 sm:flex-row">
                    {/* IMAGE PLACEHOLDER: only artwork reports carry an image. */}
                    {item.image && (
                      <ImageBox src={item.image} alt="Reported artwork" tint="red"
                        className="h-24 w-full shrink-0 rounded-lg sm:w-32" label="Artwork" />
                    )}

                    <div className="min-w-0 flex-1">
                      <p className="whitespace-pre-wrap text-[13px] leading-relaxed text-[var(--text-primary)]">
                        {item.text || <em className="text-[var(--text-muted)]">(no text)</em>}
                      </p>

                      <p className="mt-2 text-[11.5px] text-[var(--text-muted)]">
                        By{' '}
                        <Link href={`/profile/${item.author?._id}`}
                          className="text-[var(--text-secondary)] hover:underline">
                          {item.author?.name ?? 'Unknown'}
                        </Link>
                        {item.author?.email && ` · ${item.author.email}`}
                      </p>

                      <div className="mt-3 flex gap-1.5">
                        <Button variant="danger" onClick={() => handleModerate(item, 'remove')}>
                          <Trash2 size={12} /> Remove content
                        </Button>
                        <Button variant="ghost" onClick={() => handleModerate(item, 'dismiss')}>
                          <Check size={12} /> Dismiss report
                        </Button>
                      </div>
                    </div>
                  </div>
                </Card>
              ))}
            </div>
          )}
        </>
      )}
    </>
  )
}
