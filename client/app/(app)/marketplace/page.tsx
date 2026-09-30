// app/(app)/marketplace/page.tsx  ->  /marketplace
// FR-17 (list) + FR-18 (browse/search) / UC-13, UC-14.
//
// Same pattern as Canverses: everyone browses and filters the identical grid;
// only Artists get the "List artwork" button (SRS 2.2).
//
// SCOPE NOTE: there is no cart, checkout or payment anywhere — the platform
// facilitates discovery and contact only (SRS 2.3). "Enquire" is the end of it.

'use client'

import Link from 'next/link'
import { useEffect, useState } from 'react'
import { Plus, Search, SlidersHorizontal } from 'lucide-react'
import { apiError, fieldErrors, marketplace } from '@/lib/api'
import { useSession } from '@/lib/useSession'
import {
  Badge, Button, Card, EmptyState, ErrorNote, Field, ImageBox, Modal,
  PageHeader, Spinner, formatPrice, inputClass,
} from '@/app/components/ui'
import { LISTING_CATEGORIES, type Listing } from '@/types'

type Sort = 'newest' | 'price-asc' | 'price-desc'

export default function MarketplacePage() {
  const { canListArtwork } = useSession()

  const [listings, setListings] = useState<Listing[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [modalOpen, setModalOpen] = useState(false)

  // FR-18 filters
  const [q, setQ] = useState('')
  const [category, setCategory] = useState('')
  const [maxPrice, setMaxPrice] = useState('')
  const [sort, setSort] = useState<Sort>('newest')
  const [showFilters, setShowFilters] = useState(false)

  // Re-fetch whenever a filter changes. The debounce stops a request firing on
  // every keystroke — it waits until typing pauses for 350ms.
  useEffect(() => {
    const timer = setTimeout(() => {
      setLoading(true)
      marketplace.browse({
        q: q || undefined,
        category: category || undefined,
        maxPrice: maxPrice || undefined,
        sort,
      })
        .then((r) => setListings(r.listings))
        .catch((err) => setError(apiError(err)))
        .finally(() => setLoading(false))
    }, 350)

    return () => clearTimeout(timer) // cancel the pending request on re-run
  }, [q, category, maxPrice, sort])

  return (
    <>
      <PageHeader
        eyebrow="Marketplace"
        title="Work for sale"
        subtitle="Browse original work by Kenyan artists. Enquiries go straight to the artist — AZY does not handle payment."
        accent="green"
        action={
          canListArtwork && (
            <Button variant="accent" onClick={() => setModalOpen(true)}>
              <Plus size={14} /> List artwork
            </Button>
          )
        }
      />

      <ErrorNote message={error} />

      {/* --- Search & filters (FR-18) — available to every role --- */}
      <div className="mb-5">
        <div className="flex gap-2">
          <div className="flex flex-1 items-center gap-2 rounded-lg border
            border-[var(--border-subtle)] px-3 focus-within:border-[var(--azy-green)]">
            <Search size={14} className="shrink-0 text-[var(--text-muted)]" />
            <input value={q} onChange={(e) => setQ(e.target.value)}
              placeholder="Search by title or description…"
              className="w-full bg-transparent py-2 text-[13px] outline-none
                placeholder:text-[var(--text-muted)]" />
          </div>

          <Button variant="ghost" onClick={() => setShowFilters((v) => !v)}>
            <SlidersHorizontal size={13} /> Filters
          </Button>
        </div>

        {showFilters && (
          <div className="mt-2.5 grid gap-2.5 rounded-lg border border-[var(--border-subtle)]
            bg-[var(--surface-cream)] p-3 sm:grid-cols-3">
            <select value={category} onChange={(e) => setCategory(e.target.value)}
              className={`${inputClass} text-[13px]`}>
              <option value="">All categories</option>
              {LISTING_CATEGORIES.map((c) => <option key={c} value={c}>{c}</option>)}
            </select>

            <input type="number" min={0} value={maxPrice}
              onChange={(e) => setMaxPrice(e.target.value)}
              placeholder="Max price (KES)" className={`${inputClass} text-[13px]`} />

            <select value={sort} onChange={(e) => setSort(e.target.value as Sort)}
              className={`${inputClass} text-[13px]`}>
              <option value="newest">Newest first</option>
              <option value="price-asc">Price: low to high</option>
              <option value="price-desc">Price: high to low</option>
            </select>
          </div>
        )}
      </div>

      {loading ? (
        <Spinner label="Loading listings" />
      ) : listings.length === 0 ? (
        <EmptyState
          title="Nothing matches that"
          hint={q || category || maxPrice
            ? 'Try widening your filters.'
            : canListArtwork
              ? 'Be the first artist to list a piece.'
              : 'No artist has listed work yet.'}
        />
      ) : (
        <div className="grid grid-cols-2 gap-3 lg:grid-cols-3">
          {listings.map((listing) => (
            <Card key={listing._id} as="link" href={`/marketplace/${listing._id}`}
              className="overflow-hidden">
              {/* IMAGE PLACEHOLDER: the first URL in imageUrls is the cover. */}
              <ImageBox src={listing.imageUrls?.[0]} alt={listing.title} tint="green"
                className="h-36 w-full" label="Artwork image" />

              <div className="p-3">
                <div className="mb-1.5 flex items-center gap-1.5">
                  <Badge tone="neutral">{listing.category}</Badge>
                  {/* Status is set by the artist — AZY can't detect an
                      off-platform sale (SRS 2.3). */}
                  {listing.status !== 'available' && (
                    <Badge tone="red">{listing.status}</Badge>
                  )}
                </div>

                <p className="line-clamp-1 text-[13px] font-medium text-[var(--text-primary)]">
                  {listing.title}
                </p>
                <p className="mt-0.5 text-[11px] text-[var(--text-muted)]">
                  {listing.artistId?.name}
                </p>
                <p className="font-display mt-1.5 text-sm font-semibold text-[var(--azy-red)]">
                  {formatPrice(listing.price, listing.currency)}
                </p>
              </div>
            </Card>
          ))}
        </div>
      )}

      {canListArtwork && (
        <p className="mt-6 text-center text-[11px] text-[var(--text-muted)]">
          <Link href="/dashboard/listings" className="hover:underline">
            Manage your listings and enquiries →
          </Link>
        </p>
      )}

      <ListingModal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        onCreated={(l) => setListings((prev) => [l, ...prev])}
      />
    </>
  )
}

// --- Create-listing form (Artists only, FR-17) ----------------------------
function ListingModal({
  open, onClose, onCreated,
}: {
  open: boolean
  onClose: () => void
  onCreated: (l: Listing) => void
}) {
  const [form, setForm] = useState({
    title: '', description: '', price: '', category: 'Painting', images: '',
  })
  const [saving, setSaving] = useState(false)
  const [errors, setErrors] = useState<Record<string, string>>({})
  const [error, setError] = useState<string | null>(null)

  // One handler for every text field, keyed by the input's name attribute.
  const set = (key: keyof typeof form) => (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) =>
    setForm((f) => ({ ...f, [key]: e.target.value }))

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    setSaving(true)
    setError(null)
    setErrors({})
    try {
      const { listing } = await marketplace.create({
        title: form.title,
        description: form.description,
        price: Number(form.price),
        category: form.category,
        // The textarea takes one URL per line; split and drop the blanks.
        imageUrls: form.images.split('\n').map((s) => s.trim()).filter(Boolean),
      })
      onCreated(listing)
      setForm({ title: '', description: '', price: '', category: 'Painting', images: '' })
      onClose()
    } catch (err) {
      setErrors(fieldErrors(err))
      setError(apiError(err))
    } finally {
      setSaving(false)
    }
  }

  return (
    <Modal open={open} onClose={onClose} title="List artwork for sale">
      <form onSubmit={handleSubmit}>
        <ErrorNote message={error} />

        <Field label="Title" error={errors.title}>
          <input value={form.title} onChange={set('title')} className={inputClass}
            placeholder="e.g. Morning in Kibera" />
        </Field>

        <Field label="Description" error={errors.description}>
          <textarea value={form.description} onChange={set('description')} rows={3}
            className={`${inputClass} resize-none`}
            placeholder="Medium, dimensions, and anything a buyer should know" />
        </Field>

        <div className="grid grid-cols-2 gap-2.5">
          <Field label="Price (KES)" error={errors.price}>
            <input type="number" min={0} value={form.price} onChange={set('price')}
              className={inputClass} placeholder="25000" />
          </Field>

          <Field label="Category">
            <select value={form.category} onChange={set('category')} className={inputClass}>
              {LISTING_CATEGORIES.map((c) => <option key={c} value={c}>{c}</option>)}
            </select>
          </Field>
        </div>

        {/* IMAGE PLACEHOLDER: up to six image URLs, one per line. */}
        <Field label="Image links" error={errors.imageUrls}
          hint="One URL per line, up to 6. The first becomes the cover image.">
          <textarea value={form.images} onChange={set('images')} rows={3}
            placeholder={'https://…\nhttps://…'}
            className={`${inputClass} resize-none text-[12px]`} />
        </Field>

        <p className="mb-3 rounded-lg bg-[var(--surface-cream)] px-3 py-2 text-[11px]
          leading-relaxed text-[var(--text-secondary)]">
          Buyers contact you through an in-platform enquiry. AZY does not process
          payments — you arrange that with the buyer directly.
        </p>

        <Button type="submit" variant="accent" loading={saving}
          disabled={!form.title.trim() || !form.price} className="w-full">
          Publish listing
        </Button>
      </form>
    </Modal>
  )
}
