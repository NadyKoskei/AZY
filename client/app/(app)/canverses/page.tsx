// app/(app)/canverses/page.tsx  ->  /canverses
// FR-16 / UC-12 — the shared visual gallery.
//
// The role split in action: EVERY role scrolls and likes this gallery, but the
// "Share artwork" button only renders for Artists (SRS 2.2). An Enthusiast sees
// the identical page, minus that one button.

'use client'

import Link from 'next/link'
import { useEffect, useState } from 'react'
import { Heart, Plus, Trash2 } from 'lucide-react'
import { apiError, canverses, fieldErrors } from '@/lib/api'
import { useSession } from '@/lib/useSession'
import {
  Avatar, Button, Card, EmptyState, ErrorNote, Field, ImageBox, Modal,
  PageHeader, Spinner, inputClass, timeAgo,
} from '@/app/components/ui'
import type { Canverse } from '@/types'

export default function CanversesPage() {
  // canShareCanverse is true for artists (and admins) — see lib/useSession.ts.
  const { canShareCanverse } = useSession()

  const [items, setItems] = useState<Canverse[]>([])
  const [page, setPage] = useState(1)
  const [hasMore, setHasMore] = useState(false)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [modalOpen, setModalOpen] = useState(false)

  useEffect(() => { load(1) }, [])

  async function load(target: number) {
    try {
      const { items: batch, hasMore } = await canverses.list(target)
      setItems((prev) => (target === 1 ? batch : [...prev, ...batch]))
      setHasMore(hasMore)
      setPage(target)
    } catch (err) {
      setError(apiError(err))
    } finally {
      setLoading(false)
    }
  }

  async function handleLike(item: Canverse) {
    // Optimistic: update the heart now, reconcile with the server after.
    const before = { liked: item.likedByMe, count: item.likeCount }
    const patch = (liked: boolean, likeCount: number) =>
      setItems((prev) => prev.map((i) => (i._id === item._id ? { ...i, likedByMe: liked, likeCount } : i)))

    patch(!before.liked, before.count + (before.liked ? -1 : 1))
    try {
      const { liked, likeCount } = await canverses.toggleLike(item._id)
      patch(liked, likeCount)
    } catch {
      patch(before.liked, before.count) // roll back on failure
    }
  }

  async function handleDelete(id: string) {
    if (!confirm('Remove this artwork from Canverses?')) return
    try {
      await canverses.remove(id)
      setItems((prev) => prev.filter((i) => i._id !== id))
    } catch (err) {
      setError(apiError(err))
    }
  }

  return (
    <>
      <PageHeader
        eyebrow="Canverses"
        title="The gallery wall"
        subtitle="Work shared by artists across Kenya. Everyone browses; artists post."
        accent="green"
        action={
          // The only role-conditional element on the page (FR-16).
          canShareCanverse && (
            <Button variant="accent" onClick={() => setModalOpen(true)}>
              <Plus size={14} /> Share artwork
            </Button>
          )
        }
      />

      <ErrorNote message={error} />

      {loading ? (
        <Spinner label="Hanging the gallery" />
      ) : items.length === 0 ? (
        <EmptyState
          title="The wall is empty"
          hint={canShareCanverse
            ? 'Share your first piece and it appears here for everyone.'
            : 'Artists have not shared anything yet. Check back soon.'}
        />
      ) : (
        // A masonry-ish responsive grid. columns-* is CSS multi-column, which
        // lets tiles of different heights pack together without JS.
        <div className="columns-2 gap-3 md:columns-3 [&>*]:mb-3">
          {items.map((item) => (
            <Card key={item._id} className="break-inside-avoid overflow-hidden">
              {/* IMAGE PLACEHOLDER: imageUrl is required by the schema, but if
                  the link is dead ImageBox still shows a tinted tile. */}
              <ImageBox src={item.imageUrl} alt={item.caption || 'Artwork'} tint="green"
                className="min-h-40 w-full" label="Artwork image" />

              <div className="p-3">
                {item.caption && (
                  <p className="mb-2 text-[12.5px] leading-relaxed text-[var(--text-secondary)]">
                    {item.caption}
                  </p>
                )}

                <div className="flex items-center gap-2">
                  <Avatar name={item.artistId?.name} size={24} />
                  <Link href={`/profile/${item.artistId?._id}`}
                    className="min-w-0 flex-1 truncate text-[12px] font-medium
                      text-[var(--text-primary)] hover:underline">
                    {item.artistId?.name}
                  </Link>

                  {/* Liking is open to all roles — engagement, not authorship. */}
                  <button onClick={() => handleLike(item)}
                    className="flex items-center gap-1 text-[11px] text-[var(--text-muted)]
                      transition-colors hover:text-[var(--azy-red)]">
                    <Heart size={12} fill={item.likedByMe ? 'var(--azy-red)' : 'none'}
                      className={item.likedByMe ? 'text-[var(--azy-red)]' : ''} />
                    {item.likeCount || ''}
                  </button>

                  {item.isMine && (
                    <button onClick={() => handleDelete(item._id)} aria-label="Remove"
                      className="text-[var(--text-muted)] transition-colors hover:text-[var(--azy-red)]">
                      <Trash2 size={11} />
                    </button>
                  )}
                </div>

                <p className="mt-1.5 text-[10px] text-[var(--text-muted)]">{timeAgo(item.createdAt)}</p>
              </div>
            </Card>
          ))}
        </div>
      )}

      {hasMore && !loading && (
        <div className="mt-5 flex justify-center">
          <Button variant="ghost" onClick={() => load(page + 1)}>Load more</Button>
        </div>
      )}

      <ShareModal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        onShared={(item) => setItems((prev) => [item, ...prev])}
      />
    </>
  )
}

// --- Share form (Artists only) -------------------------------------------
function ShareModal({
  open, onClose, onShared,
}: {
  open: boolean
  onClose: () => void
  onShared: (item: Canverse) => void
}) {
  const [imageUrl, setImageUrl] = useState('')
  const [caption, setCaption] = useState('')
  const [saving, setSaving] = useState(false)
  const [errors, setErrors] = useState<Record<string, string>>({})
  const [error, setError] = useState<string | null>(null)

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    setSaving(true)
    setError(null)
    setErrors({})
    try {
      const { item } = await canverses.share({ imageUrl, caption })
      onShared(item)
      // Reset so reopening the modal starts clean.
      setImageUrl('')
      setCaption('')
      onClose()
    } catch (err) {
      // fieldErrors() pulls the per-field messages express-validator returned,
      // so the exact input that failed gets highlighted.
      setErrors(fieldErrors(err))
      setError(apiError(err))
    } finally {
      setSaving(false)
    }
  }

  return (
    <Modal open={open} onClose={onClose} title="Share artwork">
      <form onSubmit={handleSubmit}>
        <ErrorNote message={error} />

        <Field label="Image link" error={errors.imageUrl}
          hint="Paste a direct image URL — file uploads are not part of this version.">
          <input value={imageUrl} onChange={(e) => setImageUrl(e.target.value)}
            placeholder="https://…" className={inputClass} />
        </Field>

        {/* Live preview so a broken link is obvious before posting. */}
        <ImageBox src={imageUrl} alt="Preview" tint="green" label="Image preview"
          className="mb-3 h-36 w-full rounded-lg" />

        <Field label="Caption" error={errors.caption}>
          <textarea value={caption} onChange={(e) => setCaption(e.target.value)}
            rows={3} maxLength={400} placeholder="Title, medium, or a note about the piece"
            className={`${inputClass} resize-none`} />
        </Field>

        <Button type="submit" variant="accent" loading={saving} disabled={!imageUrl.trim()}
          className="w-full">
          Share to Canverses
        </Button>
      </form>
    </Modal>
  )
}
