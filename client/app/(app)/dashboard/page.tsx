// app/(app)/dashboard/page.tsx  ->  /dashboard
// FR-02 / UC-02: the ONE dashboard every role lands on after login.
//
// Read SRS 2.2 alongside this file. There is no separate collective dashboard
// or artist dashboard — the page is the same for everybody. What changes is the
// "What you can do here" panel, which lists the actions this role is permitted.

'use client'

import Link from 'next/link'
import { useEffect, useState } from 'react'
import { ArrowRight, Calendar, Image as ImageIcon, MessageSquare, Plus, ShoppingBag, Users } from 'lucide-react'
import { feed, users as usersApi } from '@/lib/api'
import { useSession } from '@/lib/useSession'
import { Avatar, Badge, Card, EmptyState, PageHeader, RoleBadge, Spinner, timeAgo } from '@/app/components/ui'
import type { UserRole } from '@/types'

// The role -> permitted-actions map from SRS 2.2, expressed as UI.
// Every role gets the same *links*; only this list differs.
const ROLE_ACTIONS: Record<UserRole, { label: string; href: string }[]> = {
  artist: [
    { label: 'List artwork for sale', href: '/marketplace' },
    { label: 'Share to Canverses', href: '/canverses' },
    { label: 'Request to join a collective', href: '/collectives' },
  ],
  collective: [
    { label: 'Create your collective', href: '/collectives' },
    { label: 'Review membership requests', href: '/collectives' },
    { label: 'Post an event', href: '/events' },
  ],
  space: [
    { label: 'List your creative space', href: '/spaces' },
    { label: 'Post an event', href: '/events' },
    { label: 'See your pin on the map', href: '/spaces/map' },
  ],
  enthusiast: [
    { label: 'Join the conversation', href: '/converse' },
    { label: 'Browse the marketplace', href: '/marketplace' },
    { label: 'Follow artists and spaces', href: '/collectives' },
  ],
  admin: [
    { label: 'Moderate flagged content', href: '/admin' },
    { label: 'Manage user accounts', href: '/admin' },
    { label: 'Write a Discover article', href: '/discover' },
  ],
}

// Shortcuts to the four shared spaces — identical for every role by design.
const SHARED_SPACES = [
  { href: '/converse', label: 'Converse', note: 'Talk art with everyone', icon: MessageSquare, tone: 'red' as const },
  { href: '/canverses', label: 'Canverses', note: 'Scroll the gallery', icon: ImageIcon, tone: 'green' as const },
  { href: '/marketplace', label: 'Marketplace', note: 'Browse work for sale', icon: ShoppingBag, tone: 'gold' as const },
  { href: '/events', label: 'Events', note: 'What is coming up', icon: Calendar, tone: 'neutral' as const },
]

export default function DashboardPage() {
  const { user, loading: sessionLoading } = useSession()

  const [summary, setSummary] = useState<{ followingCount: number; pendingRequests: number } | null>(null)
  const [activity, setActivity] = useState<Awaited<ReturnType<typeof feed>>['items']>([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    // Both requests are independent, so fire them together rather than in
    // sequence. Failures are swallowed: an empty dashboard beats an error page.
    Promise.all([
      usersApi.summary().catch(() => null),
      feed().catch(() => null),
    ]).then(([s, f]) => {
      if (s) setSummary(s)
      if (f) setActivity(f.items)
      setLoading(false)
    })
  }, [])

  if (sessionLoading) return <Spinner label="Loading your dashboard" />

  const actions = user?.role === 'artist'
    ? [
        { label: 'Add a portfolio piece', href: `/profile/${user.id}?tab=portfolio` },
        ...ROLE_ACTIONS.artist,
      ]
    : ROLE_ACTIONS[user?.role ?? 'enthusiast']

  return (
    <>
      <PageHeader
        eyebrow="Dashboard"
        title={`Karibu, ${user?.name?.split(' ')[0] ?? 'friend'}`}
        subtitle="Everything on AZY is shared — the same feeds, the same marketplace, the same map. Your role decides what you can add to them."
        action={<RoleBadge role={user?.role} />}
      />

      {/* FR-07: a collective admin's most urgent task, surfaced up front. */}
      {!!summary?.pendingRequests && (
        <Link href="/collectives" className="mb-5 flex items-center justify-between gap-3 rounded-xl
          border border-[rgba(26,107,58,0.3)] bg-[var(--surface-green-tint)] px-4 py-3">
          <span className="text-[13px] text-[var(--azy-green)]">
            {summary.pendingRequests} membership {summary.pendingRequests === 1 ? 'request' : 'requests'} waiting for your review
          </span>
          <ArrowRight size={15} className="shrink-0 text-[var(--azy-green)]" />
        </Link>
      )}

      {/* The four shared spaces */}
      <div className="mb-7 grid grid-cols-2 gap-2.5 lg:grid-cols-4">
        {SHARED_SPACES.map(({ href, label, note, icon: Icon, tone }) => (
          <Card key={href} as="link" href={href} className="p-4">
            <Icon size={19} strokeWidth={1.6}
              className={tone === 'green' ? 'text-[var(--azy-green)]' : 'text-[var(--azy-red)]'} />
            <p className="mt-2.5 text-[13px] font-medium text-[var(--text-primary)]">{label}</p>
            <p className="mt-0.5 text-[11px] text-[var(--text-muted)]">{note}</p>
          </Card>
        ))}
      </div>

      <div className="grid gap-5 lg:grid-cols-[1.6fr_1fr]">
        {/* FR-14: activity from people, collectives and spaces you follow. */}
        <section>
          <h2 className="font-display mb-3 text-base font-semibold text-[var(--text-primary)]">
            Your feed
          </h2>

          {loading ? (
            <Spinner label="Gathering updates" />
          ) : activity.length === 0 ? (
            <EmptyState
              title="Your feed is quiet"
              hint="Follow artists, collectives and spaces and their new posts, artworks and events land here."
              action={
                <Link href="/collectives"
                  className="text-[13px] font-medium text-[var(--azy-red)] hover:underline">
                  Find people to follow →
                </Link>
              }
            />
          ) : (
            <div className="flex flex-col gap-2.5">
              {activity.map((item, i) => <FeedRow key={i} item={item} />)}
            </div>
          )}
        </section>

        {/* The one genuinely role-specific panel on this page (SRS 2.2). */}
        <aside>
          <h2 className="font-display mb-3 text-base font-semibold text-[var(--text-primary)]">
            What you can do here
          </h2>

          <Card className="p-4">
            <div className="mb-3 flex items-center gap-2">
              <RoleBadge role={user?.role} />
              <span className="text-[11px] text-[var(--text-muted)]">
                your posting rights
              </span>
            </div>

            <ul className="flex flex-col gap-1.5">
              {actions.map((a) => (
                <li key={a.label}>
                  <Link href={a.href}
                    className="flex items-center gap-2 text-[13px] text-[var(--text-secondary)]
                      transition-colors hover:text-[var(--azy-red)]">
                    <Plus size={12} className="shrink-0 text-[var(--azy-red)]" /> {a.label}
                  </Link>
                </li>
              ))}
            </ul>

            <p className="mt-4 border-t border-[var(--border-faint)] pt-3 text-[11px]
              leading-relaxed text-[var(--text-muted)]">
              Everyone can post in Converse, and everyone can browse every section
              — including the ones they cannot post to.
            </p>
          </Card>

          <Card className="mt-3 flex items-center gap-3 p-4">
            <Users size={17} className="text-[var(--azy-green)]" />
            <div>
              <p className="text-[13px] font-medium text-[var(--text-primary)]">
                Following {summary?.followingCount ?? 0}
              </p>
              <p className="text-[11px] text-[var(--text-muted)]">people, collectives and spaces</p>
            </div>
          </Card>
        </aside>
      </div>
    </>
  )
}

// One row of the personalised feed. The API returns a discriminated union
// ({ kind, data }), so this switches on `kind` to render the right shape.
function FeedRow({ item }: { item: { kind: string; at: string; data: Record<string, unknown> } }) {
  const d = item.data as Record<string, never>

  if (item.kind === 'post') {
    const author = d.authorId as unknown as { _id: string; name: string }
    return (
      <Card className="flex gap-3 p-3.5">
        <Avatar name={author?.name} size={32} />
        <div className="min-w-0">
          <p className="text-[12px] text-[var(--text-muted)]">
            <Link href={`/profile/${author?._id}`} className="font-medium text-[var(--text-primary)]">
              {author?.name}
            </Link>{' '}
            posted · {timeAgo(item.at)}
          </p>
          <p className="mt-1 line-clamp-3 text-[13px] text-[var(--text-secondary)]">
            {d.content as unknown as string}
          </p>
        </div>
      </Card>
    )
  }

  if (item.kind === 'event') {
    const from = (d.collectiveId ?? d.spaceId) as unknown as { name: string } | null
    return (
      <Card className="flex items-start gap-3 p-3.5">
        <Calendar size={17} className="mt-0.5 shrink-0 text-[var(--azy-green)]" />
        <div className="min-w-0">
          <Badge tone="green">Event</Badge>
          <p className="mt-1.5 text-[13px] font-medium text-[var(--text-primary)]">
            {d.title as unknown as string}
          </p>
          <p className="text-[11px] text-[var(--text-muted)]">
            {from?.name} · {new Date(d.date as unknown as string).toLocaleDateString('en-KE')}
          </p>
        </div>
      </Card>
    )
  }

  // kind === 'artwork'
  const artist = d.artistId as unknown as { _id: string; name: string }
  return (
    <Card as="link" href="/canverses" className="flex items-center gap-3 p-3.5">
      <ImageIcon size={17} className="shrink-0 text-[var(--azy-red)]" />
      <div className="min-w-0">
        <p className="text-[12px] text-[var(--text-muted)]">
          <span className="font-medium text-[var(--text-primary)]">{artist?.name}</span>{' '}
          shared new work · {timeAgo(item.at)}
        </p>
        {!!d.caption && (
          <p className="mt-0.5 line-clamp-1 text-[13px] text-[var(--text-secondary)]">
            {d.caption as unknown as string}
          </p>
        )}
      </div>
    </Card>
  )
}
