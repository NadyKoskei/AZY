// app/(app)/search/page.tsx  ->  /search?q=…
// FR-13 — one keyword across artists, collectives, spaces, events, marketplace
// and Converse. This is where the search box in AppNav sends you.
//
// Available to every role with no gate: search reads the shared sections, so
// anyone who can see those pages can search them.
//
// NOTE ON THE <Suspense> WRAPPER AT THE BOTTOM OF THIS FILE:
// useSearchParams() cannot be resolved while Next.js prerenders the page — the
// query string isn't known until a real request arrives. Without a Suspense
// boundary the whole route is forced into client-side rendering and Next warns
// about it during `npm run build`. Wrapping the part that reads the params keeps
// the rest of the page prerenderable.

'use client'

import { useSearchParams } from 'next/navigation'
import { Suspense, useEffect, useState } from 'react'
import {
  Building2, Calendar, MessageSquare, ShoppingBag, Users,
} from 'lucide-react'
import { apiError, search as searchApi } from '@/lib/api'
import {
  Avatar, Badge, Card, EmptyState, ErrorNote, ImageBox, PageHeader,
  RoleBadge, Spinner, formatEventDate, formatPrice, timeAgo,
} from '@/app/components/ui'
import type { Collective, Event, Listing, Space, UserRole } from '@/types'

// Mirrors the shape of searchController's response. Each key is optional
// because the API omits a group entirely when the query is too short.
interface SearchResults {
  users?: Array<{ _id: string; name: string; role: UserRole }>
  collectives?: Collective[]
  spaces?: Space[]
  events?: Event[]
  listings?: Listing[]
  posts?: Array<{ _id: string; content: string; authorId: { name: string }; createdAt: string }>
}

function SearchResultsView() {
  const searchParams = useSearchParams()
  const query = searchParams.get('q') ?? ''

  const [results, setResults] = useState<SearchResults>({})
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    // Everything sits inside an inner async function, because state must not be
    // set synchronously in an effect body — see the same note in
    // app/(app)/events/page.tsx.
    const run = async () => {
      // The backend returns nothing for fewer than 2 characters, so don't
      // bother asking — match that rule here rather than firing a pointless
      // request, and clear whatever the previous query found.
      if (query.trim().length < 2) {
        setResults({})
        return
      }

      setLoading(true)
      setError(null)
      try {
        const r = await searchApi(query)
        setResults(r.results)
      } catch (err) {
        setError(apiError(err))
      } finally {
        setLoading(false)
      }
    }
    run()
  }, [query])

  // How many hits in total, across every group.
  const total = Object.values(results).reduce((sum, group) => sum + (group?.length ?? 0), 0)

  return (
    <>
      <PageHeader
        eyebrow="Search"
        title={query ? `Results for "${query}"` : 'Search AZY'}
        subtitle={
          query.trim().length < 2
            ? 'Type at least two characters in the search box at the top of the page.'
            : loading ? 'Searching…' : `${total} result${total === 1 ? '' : 's'} across the platform.`
        }
      />

      <ErrorNote message={error} />

      {loading ? (
        <Spinner label="Searching" />
      ) : query.trim().length < 2 ? (
        <EmptyState
          title="Nothing to search for yet"
          hint="One keyword searches artists, collectives, spaces, events, the Marketplace and Converse at once."
        />
      ) : total === 0 ? (
        <EmptyState
          title="No matches"
          hint="Try a shorter or more general word — the search matches partial names, so “nai” finds “Nairobi”."
        />
      ) : (
        <div className="flex flex-col gap-7">

          {/* --- People ---------------------------------------------------- */}
          <Group title="People" icon={Users} count={results.users?.length}>
            <div className="grid gap-2 sm:grid-cols-2">
              {results.users?.map((u) => (
                <Card key={u._id} as="link" href={`/profile/${u._id}`}
                  className="flex items-center gap-3 p-3">
                  <Avatar name={u.name} size={34} />
                  <div className="min-w-0">
                    <p className="truncate text-[13.5px] font-medium text-[var(--text-primary)]">
                      {u.name}
                    </p>
                    <RoleBadge role={u.role} />
                  </div>
                </Card>
              ))}
            </div>
          </Group>

          {/* --- Collectives ---------------------------------------------- */}
          <Group title="Collectives" icon={Users} count={results.collectives?.length}>
            <div className="grid gap-2 sm:grid-cols-2">
              {results.collectives?.map((c) => (
                <Card key={c._id} as="link" href={`/collectives/${c._id}`}
                  className="flex items-center gap-3 p-3">
                  <ImageBox src={c.logoUrl} alt={c.name} tint="green"
                    className="h-10 w-10 shrink-0 rounded-lg" />
                  <div className="min-w-0">
                    <p className="truncate text-[13.5px] font-medium text-[var(--text-primary)]">
                      {c.name}
                    </p>
                    {c.category && <Badge tone="gold">{c.category}</Badge>}
                  </div>
                </Card>
              ))}
            </div>
          </Group>

          {/* --- Spaces --------------------------------------------------- */}
          <Group title="Spaces" icon={Building2} count={results.spaces?.length}>
            <div className="grid gap-2 sm:grid-cols-2">
              {results.spaces?.map((s) => (
                <Card key={s._id} as="link" href="/spaces" className="flex items-center gap-3 p-3">
                  <ImageBox src={s.imageUrl} alt={s.name} tint="green"
                    className="h-10 w-10 shrink-0 rounded-lg" />
                  <div className="min-w-0">
                    <p className="truncate text-[13.5px] font-medium text-[var(--text-primary)]">
                      {s.name}
                    </p>
                    {s.address && (
                      <p className="truncate text-[11.5px] text-[var(--text-muted)]">{s.address}</p>
                    )}
                  </div>
                </Card>
              ))}
            </div>
          </Group>

          {/* --- Events --------------------------------------------------- */}
          <Group title="Events" icon={Calendar} count={results.events?.length}>
            <div className="flex flex-col gap-2">
              {results.events?.map((e) => (
                <Card key={e._id} as="link" href="/events" className="p-3">
                  <p className="text-[13.5px] font-medium text-[var(--text-primary)]">{e.title}</p>
                  <p className="mt-1 flex flex-wrap items-center gap-3 text-[11.5px] text-[var(--text-muted)]">
                    <span className="flex items-center gap-1">
                      <Calendar size={11} /> {formatEventDate(e.date)}
                    </span>
                    {e.location && <span>{e.location}</span>}
                  </p>
                </Card>
              ))}
            </div>
          </Group>

          {/* --- Marketplace ---------------------------------------------- */}
          <Group title="Marketplace" icon={ShoppingBag} count={results.listings?.length}>
            <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
              {results.listings?.map((l) => (
                <Card key={l._id} as="link" href={`/marketplace/${l._id}`} className="overflow-hidden">
                  <ImageBox src={l.imageUrls?.[0]} alt={l.title} tint="red"
                    className="h-28 w-full" label="Artwork" />
                  <div className="p-3">
                    <p className="truncate text-[13px] font-medium text-[var(--text-primary)]">
                      {l.title}
                    </p>
                    <p className="mt-1 text-[12px] text-[var(--azy-red)]">
                      {formatPrice(l.price, l.currency)}
                    </p>
                  </div>
                </Card>
              ))}
            </div>
          </Group>

          {/* --- Converse ------------------------------------------------- */}
          <Group title="Converse" icon={MessageSquare} count={results.posts?.length}>
            <div className="flex flex-col gap-2">
              {results.posts?.map((p) => (
                <Card key={p._id} as="link" href="/converse" className="p-3">
                  <p className="line-clamp-3 whitespace-pre-wrap text-[13px] leading-relaxed
                    text-[var(--text-primary)]">
                    {p.content}
                  </p>
                  <p className="mt-1.5 text-[11.5px] text-[var(--text-muted)]">
                    {p.authorId?.name ?? 'Unknown'} · {timeAgo(p.createdAt)}
                  </p>
                </Card>
              ))}
            </div>
          </Group>
        </div>
      )}
    </>
  )
}

// One results section. Renders nothing at all when its group is empty, so the
// page doesn't show six headings with five "no results" messages under them.
function Group({
  title, icon: Icon, count, children,
}: {
  title: string
  icon: React.ComponentType<{ size?: number }>
  count?: number
  children: React.ReactNode
}) {
  if (!count) return null

  return (
    <section>
      <h2 className="font-display mb-2.5 flex items-center gap-2 text-base font-semibold
        text-[var(--text-primary)]">
        <Icon size={15} /> {title}
        <span className="text-[12px] font-normal text-[var(--text-muted)]">({count})</span>
      </h2>
      {children}
    </section>
  )
}

// The default export wraps the params-reading component in Suspense — see the
// note at the top of this file.
export default function SearchPage() {
  return (
    <Suspense fallback={<Spinner label="Loading search" />}>
      <SearchResultsView />
    </Suspense>
  )
}
