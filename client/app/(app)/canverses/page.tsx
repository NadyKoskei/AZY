// app/(app)/canverses/page.tsx  ->  /canverses
// FR-16 / UC-12 — the shared visual gallery.
//
// The role split in action: EVERY role scrolls and likes this gallery, but the
// "Share artwork" button only renders for Artists (SRS 2.2). An Enthusiast sees
// the identical page, minus that one button.

'use client'

import Link from 'next/link'
import { useEffect, useState } from 'react'
import { AnimatePresence, motion } from 'motion/react'
import { Heart, ImageIcon, Plus, Trash2 } from 'lucide-react'
import { apiError, canverses, fieldErrors } from '@/lib/api'
import { useSession } from '@/lib/useSession'
import {
  Avatar, Button, Card, EASE_OUT, EmptyState, ErrorNote, Field, MediaFrame,
  Modal, PageHeader, PlayOverlay, Skeleton, inputClass, timeAgo,
} from '@/app/components/ui'
import MediaPicker from '@/app/components/media/MediaPicker'
import type { Canverse, MediaKind } from '@/types'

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
        <div className="columns-2 gap-4 md:columns-3 [&>*]:mb-4">
          {[220, 300, 180, 260, 200, 280].map((h, i) => (
            <Skeleton key={i} className="w-full break-inside-avoid" style={{ height: h }} />
          ))}
        </div>
      ) : items.length === 0 ? (
        <EmptyState
          icon={<ImageIcon size={20} />}
          title="The wall is empty"
          hint={canShareCanverse
            ? 'Upload a photo or video on your profile, then post it here.'
            : 'Artists have not shared anything yet. Check back soon.'}
        />
      ) : (
        // A masonry-ish responsive grid. columns-* is CSS multi-column, which
        // lets tiles of different heights pack together without JS.
        <div className="columns-2 gap-4 md:columns-3 [&>*]:mb-4">
          <AnimatePresence initial={false}>
            {items.map((item, i) => {
              const isVideo = item.mediaType === 'video'

              return (
                <motion.div
                  key={item._id}
                  layout
                  initial={{ opacity: 0, y: 14 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, scale: 0.95 }}
                  // Stagger capped so a "load more" of 12 tiles does not take
                  // a visible second to finish arriving.
                  transition={{ duration: 0.4, delay: Math.min(i % 12, 8) * 0.04, ease: EASE_OUT }}
                  className="break-inside-avoid"
                >
                  <Card interactive className="group overflow-hidden">
                    <div className="relative overflow-hidden bg-paper-deep">
                      {/* MediaFrame renders a real <video> when the artist
                          posted one, so it actually plays. */}
                      <MediaFrame
                        src={item.imageUrl}
                        kind={isVideo ? 'video' : 'image'}
                        alt={item.caption || 'Artwork'}
                        tint="green"
                        label="Artwork"
                        className={`min-h-44 w-full ${isVideo ? '' : 'transition-transform duration-[600ms] group-hover:scale-[1.03]'}`}
                      />
                      {/* Only a hint on the still frame — MediaFrame already
                          gives the video its own controls. */}
                      {isVideo && <PlayOverlay />}
                    </div>

                    <div className="p-3.5">
                      {item.caption && (
                        <p className="mb-2.5 text-[12.5px] leading-relaxed text-ink-muted">
                          {item.caption}
                        </p>
                      )}

                      <div className="flex items-center gap-2">
                        <Avatar name={item.artistId?.name} size={24} />
                        <Link href={`/profile/${item.artistId?._id}`}
                          className="min-w-0 flex-1 truncate text-[12px] font-medium
                            text-ink hover:underline">
                          {item.artistId?.name}
                        </Link>

                        {/* Liking is open to all roles — engagement, not authorship. */}
                        <motion.button
                          onClick={() => handleLike(item)}
                          whileTap={{ scale: 0.85 }}
                          aria-label={item.likedByMe ? 'Unlike' : 'Like'}
                          className="flex items-center gap-1 text-[11px] text-ink-faint
                            transition-colors hover:text-azy-red"
                        >
                          <motion.span
                            // A one-shot pop on the heart the moment it fills.
                            // Keyed on the state so it replays on every toggle.
                            key={String(item.likedByMe)}
                            initial={item.likedByMe ? { scale: 0.6 } : false}
                            animate={{ scale: 1 }}
                            transition={{ duration: 0.3, ease: [0.34, 1.56, 0.64, 1] }}
                          >
                            <Heart
                              size={12}
                              fill={item.likedByMe ? 'var(--color-azy-red)' : 'none'}
                              className={item.likedByMe ? 'text-azy-red' : ''}
                            />
                          </motion.span>
                          {item.likeCount || ''}
                        </motion.button>

                        {item.isMine && (
                          <button onClick={() => handleDelete(item._id)} aria-label="Remove"
                            className="text-ink-faint transition-colors hover:text-azy-red">
                            <Trash2 size={11} />
                          </button>
                        )}
                      </div>

                      <p className="mt-2 text-[10px] text-ink-faint">{timeAgo(item.createdAt)}</p>
                    </div>
                  </Card>
                </motion.div>
              )
            })}
          </AnimatePresence>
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
  const [mediaType, setMediaType] = useState<MediaKind>('image')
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
      const { item } = await canverses.share({ imageUrl, mediaType, caption })
      onShared(item)
      // Reset so reopening the modal starts clean.
      setImageUrl('')
      setMediaType('image')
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

        {/* Picked from your uploads rather than pasted. MediaPicker previews
            the choice, and can upload a new file without leaving this form. */}
        <MediaPicker
          label="The work"
          value={imageUrl}
          onChange={(url, kind) => { setImageUrl(url); setMediaType(kind) }}
          hint="A photo or a video. Videos play right in the gallery."
        />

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
