// app/(app)/portfolio/[userId]/page.tsx  ->  /portfolio/:userId
// FR-05 / UC-04 — the full portfolio for one artist.
//
// architecture.md lists this as its own page, separate from /profile/:userId.
// The difference: the profile shows the first six pieces as a teaser, this shows
// every piece at a larger size. Adding and removing work happens on the profile
// page, so this file stays read-only apart from the owner's delete control.
//
// Visible to every role (SRS 2.2) — an Enthusiast browses an artist's portfolio
// exactly as another artist would.

'use client'

import Link from 'next/link'
import { useParams } from 'next/navigation'
import { useEffect, useState } from 'react'
import { ArrowLeft, Trash2 } from 'lucide-react'
import { apiError, portfolios as portfoliosApi, users as usersApi } from '@/lib/api'
import {
  Avatar, Badge, Button, Card, EmptyState, ErrorNote, ImageBox, PageHeader,
  RoleBadge, Spinner,
} from '@/app/components/ui'
import type { PortfolioItem, UserRole } from '@/types'

export default function PortfolioPage() {
  const { userId } = useParams<{ userId: string }>()

  const [items, setItems] = useState<PortfolioItem[]>([])
  // Just enough about the owner to title the page properly.
  const [owner, setOwner] = useState<{
    name: string; role: UserRole; isMe: boolean; image?: string
  } | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    // Inner async function, because state must not be set synchronously in an
    // effect body — see the same note in app/(app)/events/page.tsx.
    const run = async () => {
      setLoading(true)
      try {
        // Both requests are independent, so run them together rather than
        // waiting for the first to finish before starting the second.
        const [portfolio, detail] = await Promise.all([
          portfoliosApi.list(userId),
          usersApi.get(userId),
        ])
        setItems(portfolio.items)
        setOwner({
          name: detail.user.name,
          role: detail.user.role,
          isMe: detail.user.isMe,
          image: detail.profile?.profileImage,
        })
      } catch (err) {
        setError(apiError(err))
      } finally {
        setLoading(false)
      }
    }
    run()
  }, [userId])

  async function handleDelete(id: string) {
    if (!confirm('Remove this work from the portfolio?')) return
    try {
      await portfoliosApi.remove(id)
      setItems((prev) => prev.filter((i) => i._id !== id))
    } catch (err) {
      setError(apiError(err))
    }
  }

  if (loading) return <Spinner label="Loading portfolio" />

  return (
    <>
      <Link href={`/profile/${userId}`}
        className="mb-5 inline-flex items-center gap-1.5 text-[12px] text-[var(--text-secondary)]
          transition-colors hover:text-[var(--text-primary)]">
        <ArrowLeft size={13} /> Back to profile
      </Link>

      <ErrorNote message={error} />

      <PageHeader
        eyebrow="Portfolio"
        title={owner ? `${owner.name}'s work` : 'Portfolio'}
        subtitle={`${items.length} piece${items.length === 1 ? '' : 's'}`}
      />

      {/* Owner strip — keeps context now that we've navigated away from the
          profile page. */}
      {owner && (
        <Card className="mb-5 flex items-center gap-3 p-3">
          <Avatar name={owner.name} src={owner.image} size={40} />
          <div>
            <Link href={`/profile/${userId}`}
              className="text-[13.5px] font-medium text-[var(--text-primary)] hover:underline">
              {owner.name}
            </Link>
            <div className="mt-0.5"><RoleBadge role={owner.role} /></div>
          </div>
        </Card>
      )}

      {items.length === 0 ? (
        <EmptyState
          title="Nothing in this portfolio yet"
          hint={owner?.isMe
            ? 'Add your first piece from your profile page.'
            : 'This artist has not uploaded any work.'}
          action={owner?.isMe && (
            <Link href={`/profile/${userId}`}><Button>Go to my profile</Button></Link>
          )}
        />
      ) : (
        // Two columns rather than three: this page exists to show the work
        // bigger than the profile teaser does.
        <div className="grid gap-4 sm:grid-cols-2">
          {items.map((item) => (
            <Card key={item._id} className="overflow-hidden">
              {/* The work itself — a photo or a video from the artist's
                  upload library. */}
              <ImageBox src={item.mediaUrl} alt={item.title} tint="red"
                className="h-56 w-full md:h-64" label="Artwork" />

              <div className="p-4">
                <p className="font-display text-[16px] font-semibold leading-snug text-[var(--text-primary)]">
                  {item.title}
                </p>

                <div className="mt-1.5 flex flex-wrap gap-1.5">
                  {item.medium && <Badge tone="neutral">{item.medium}</Badge>}
                  {item.year && <Badge tone="neutral">{item.year}</Badge>}
                  {/* mediaType defaults to "image"; shown only when it isn't,
                      so an ordinary image card stays uncluttered. */}
                  {item.mediaType && item.mediaType !== 'image' && (
                    <Badge tone="gold">{item.mediaType}</Badge>
                  )}
                </div>

                {item.description && (
                  <p className="mt-2.5 whitespace-pre-wrap text-[13px] leading-relaxed
                    text-[var(--text-secondary)]">
                    {item.description}
                  </p>
                )}

                {owner?.isMe && (
                  <Button variant="danger" onClick={() => handleDelete(item._id)} className="mt-3">
                    <Trash2 size={12} /> Remove
                  </Button>
                )}
              </div>
            </Card>
          ))}
        </div>
      )}
    </>
  )
}
