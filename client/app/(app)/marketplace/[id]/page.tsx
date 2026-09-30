// app/(app)/marketplace/[id]/page.tsx  ->  /marketplace/:id
// FR-19 / UC-14 — listing detail and the in-platform enquiry.
//
// Any authenticated role can enquire (no role gate). The artist who owns the
// listing sees a different view: the enquiries they've received.

'use client'

import Link from 'next/link'
import { useParams, useRouter } from 'next/navigation'
import { useEffect, useState } from 'react'
import { ArrowLeft, Mail, Trash2 } from 'lucide-react'
import { apiError, marketplace } from '@/lib/api'
import {
  Avatar, Badge, Button, Card, ErrorNote, Field, ImageBox,
  Spinner, SuccessNote, formatPrice, inputClass, timeAgo,
} from '@/app/components/ui'
import type { Listing } from '@/types'

export default function ListingDetailPage() {
  const router = useRouter()
  // In the App Router, useParams() gives the dynamic segment on the client.
  // (In a Server Component you would instead await the `params` prop, which is
  // a Promise from Next 15 onward.)
  const { id } = useParams<{ id: string }>()

  const [listing, setListing] = useState<Listing | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [notice, setNotice] = useState<string | null>(null)

  // Which of the listing's images is showing in the large frame.
  const [activeImage, setActiveImage] = useState(0)

  // Enquiry form
  const [message, setMessage] = useState('')
  const [contact, setContact] = useState('')
  const [sending, setSending] = useState(false)

  useEffect(() => {
    marketplace.get(id)
      .then((r) => setListing(r.listing))
      .catch((err) => setError(apiError(err)))
      .finally(() => setLoading(false))
  }, [id])

  async function handleEnquire(e: React.FormEvent) {
    e.preventDefault()
    setSending(true)
    setError(null)
    try {
      const r = await marketplace.enquire(id, { message, contact })
      setNotice(r.message)
      setMessage('')
      setContact('')
    } catch (err) {
      setError(apiError(err))
    } finally {
      setSending(false)
    }
  }

  async function handleDelete() {
    if (!confirm('Delete this listing permanently?')) return
    try {
      await marketplace.remove(id)
      router.push('/marketplace')
    } catch (err) {
      setError(apiError(err))
    }
  }

  // Marks it sold/reserved. AZY can't detect an off-platform sale, so the
  // artist sets this by hand (SRS 2.3).
  async function handleStatus(status: Listing['status']) {
    try {
      const { listing: updated } = await marketplace.update(id, { status })
      setListing((prev) => (prev ? { ...prev, status: updated.status } : prev))
    } catch (err) {
      setError(apiError(err))
    }
  }

  if (loading) return <Spinner label="Loading listing" />
  if (!listing) return <ErrorNote message={error ?? 'Listing not found.'} />

  return (
    <>
      <Link href="/marketplace"
        className="mb-5 inline-flex items-center gap-1.5 text-[12px] text-[var(--text-secondary)]
          transition-colors hover:text-[var(--text-primary)]">
        <ArrowLeft size={13} /> Back to marketplace
      </Link>

      <ErrorNote message={error} />
      <SuccessNote message={notice} onDone={() => setNotice(null)} />

      <div className="grid gap-6 lg:grid-cols-[1.2fr_1fr]">
        {/* --- Images --- */}
        <div>
          {/* IMAGE PLACEHOLDER: falls back to a tinted tile when the listing has
              no images or the link is broken. */}
          <ImageBox src={listing.imageUrls?.[activeImage]} alt={listing.title} tint="green"
            className="h-72 w-full rounded-xl md:h-96" label="Artwork image" />

          {/* Thumbnail strip — only when there is more than one image. */}
          {listing.imageUrls?.length > 1 && (
            <div className="mt-2.5 flex gap-2">
              {listing.imageUrls.map((url, i) => (
                <button key={i} onClick={() => setActiveImage(i)}
                  className={`overflow-hidden rounded-lg border-2 transition-colors
                    ${i === activeImage ? 'border-[var(--azy-green)]' : 'border-transparent'}`}>
                  <ImageBox src={url} alt="" tint="cream" className="h-14 w-14" />
                </button>
              ))}
            </div>
          )}
        </div>

        {/* --- Details --- */}
        <div>
          <div className="mb-2 flex items-center gap-2">
            <Badge tone="neutral">{listing.category}</Badge>
            {listing.status !== 'available' && <Badge tone="red">{listing.status}</Badge>}
          </div>

          <h1 className="font-display text-2xl font-semibold text-[var(--text-primary)]">
            {listing.title}
          </h1>

          <p className="font-display mt-1.5 text-xl font-semibold text-[var(--azy-red)]">
            {formatPrice(listing.price, listing.currency)}
          </p>

          {listing.description && (
            <p className="mt-3 whitespace-pre-wrap text-[13.5px] leading-relaxed
              text-[var(--text-secondary)]">
              {listing.description}
            </p>
          )}

          {/* The artist behind it */}
          <Link href={`/profile/${listing.artistId?._id}`}
            className="mt-4 flex items-center gap-2.5 rounded-lg border border-[var(--border-subtle)]
              p-3 transition-colors hover:border-[rgba(26,24,22,0.2)]">
            <Avatar name={listing.artistId?.name} size={34} />
            <div>
              <p className="text-[13px] font-medium text-[var(--text-primary)]">
                {listing.artistId?.name}
              </p>
              <p className="text-[11px] text-[var(--text-muted)]">View portfolio and profile</p>
            </div>
          </Link>

          {/* Two mutually exclusive views: the owner manages, everyone else enquires. */}
          {listing.isMine ? (
            <Card className="mt-5 p-4">
              <p className="mb-3 text-[13px] font-medium text-[var(--text-primary)]">
                Your listing
              </p>

              <div className="mb-3 flex flex-wrap gap-2">
                {(['available', 'reserved', 'sold'] as const).map((s) => (
                  <Button key={s} variant={listing.status === s ? 'accent' : 'ghost'}
                    onClick={() => handleStatus(s)}>
                    {s}
                  </Button>
                ))}
              </div>

              <Button variant="danger" onClick={handleDelete}>
                <Trash2 size={13} /> Delete listing
              </Button>

              {/* FR-19 from the artist's side. The API only includes enquiries
                  when the viewer owns the listing — buyers never see each other's. */}
              <div className="mt-4 border-t border-[var(--border-faint)] pt-3">
                <p className="mb-2 text-[12px] font-medium text-[var(--text-primary)]">
                  Enquiries ({listing.enquiries?.length ?? 0})
                </p>

                {listing.enquiries?.length ? (
                  listing.enquiries.map((enq) => (
                    <div key={enq._id} className="mb-2.5 rounded-lg bg-[var(--surface-cream)] p-2.5">
                      <p className="text-[12px] font-medium text-[var(--text-primary)]">
                        {enq.fromUserId?.name}{' '}
                        <span className="font-normal text-[var(--text-muted)]">
                          · {timeAgo(enq.createdAt)}
                        </span>
                      </p>
                      <p className="mt-0.5 text-[12.5px] text-[var(--text-secondary)]">{enq.message}</p>
                      {enq.contact && (
                        <p className="mt-1 text-[11px] text-[var(--azy-green)]">
                          Reach them: {enq.contact}
                        </p>
                      )}
                    </div>
                  ))
                ) : (
                  <p className="text-[12px] text-[var(--text-muted)]">No enquiries yet.</p>
                )}
              </div>
            </Card>
          ) : (
            <Card className="mt-5 p-4">
              <p className="mb-1 text-[13px] font-medium text-[var(--text-primary)]">
                Enquire about this piece
              </p>
              <p className="mb-3 text-[11px] leading-relaxed text-[var(--text-muted)]">
                Your message goes to the artist as an in-platform enquiry. Payment
                and delivery are arranged between the two of you.
              </p>

              <form onSubmit={handleEnquire}>
                <Field label="Message">
                  <textarea value={message} onChange={(e) => setMessage(e.target.value)}
                    rows={3} maxLength={600} className={`${inputClass} resize-none`}
                    placeholder="Is this still available? I'd like to know more about…" />
                </Field>

                <Field label="How should they reach you?"
                  hint="Phone or email — there is no direct-message system in this version.">
                  <input value={contact} onChange={(e) => setContact(e.target.value)}
                    className={inputClass} placeholder="+254 … or you@example.com" />
                </Field>

                <Button type="submit" variant="accent" loading={sending}
                  disabled={!message.trim()} className="w-full">
                  <Mail size={13} /> Send enquiry
                </Button>
              </form>
            </Card>
          )}
        </div>
      </div>
    </>
  )
}
