// app/components/media/MediaStudio.tsx
// "Upload media" — the section that appears on your OWN profile only.
//
// THE TWO-STEP IDEA THIS IMPLEMENTS:
//   1. Upload. The file goes to Cloudinary and lands in your private library.
//      Nobody else can see it. MongoDB stores only the URL (see
//      server/src/models/Media.js for why the file itself cannot live there).
//   2. Post. You pick a destination — Canverses, your portfolio, or Converse —
//      and only then does anything become public.
//
// Keeping them apart is what lets you watch a video back before the platform
// sees it, and it is why a half-finished upload never appears in a feed.

'use client'

import { useCallback, useEffect, useRef, useState } from 'react'
import { AnimatePresence, motion } from 'motion/react'
import {
  CheckCircle2, CloudUpload, Film, ImageIcon, Send, Trash2, Undo2, X,
} from 'lucide-react'
import { media as mediaApi, apiError } from '@/lib/api'
import { useSession } from '@/lib/useSession'
import type { MediaAsset, MediaTarget } from '@/types'
import { MEDIA_TARGET_LABELS } from '@/types'
import {
  Button, EASE_OUT, EmptyState, ErrorNote, Field, IconButton, MediaFrame, Modal,
  PlayOverlay, Skeleton, SuccessNote, formatBytes, formatDuration, inputClass,
} from '@/app/components/ui'

// Mirrors the server's multer limit in routes/mediaRoutes.js. Checking here
// too means a 40MB video fails instantly instead of after a long upload that
// the server was always going to reject.
const MAX_BYTES = 50 * 1024 * 1024

// One file currently uploading. Kept separate from the saved library so the
// progress bar has somewhere to live.
interface PendingUpload {
  id: string
  name: string
  percent: number
  error?: string
}

export default function MediaStudio() {
  const { user } = useSession()
  const isArtist = user?.role === 'artist' || user?.role === 'admin'

  const [library, setLibrary] = useState<MediaAsset[]>([])
  const [loading, setLoading] = useState(true)
  const [pending, setPending] = useState<PendingUpload[]>([])
  const [error, setError] = useState<string | null>(null)
  const [success, setSuccess] = useState<string | null>(null)
  const [dragging, setDragging] = useState(false)
  const [publishing, setPublishing] = useState<MediaAsset | null>(null)

  const fileInputRef = useRef<HTMLInputElement>(null)

  useEffect(() => {
    mediaApi.mine()
      .then((r) => setLibrary(r.media))
      .catch((e) => setError(apiError(e)))
      .finally(() => setLoading(false))
  }, [])

  // --- Uploading ----------------------------------------------------------

  const uploadOne = useCallback(async (file: File) => {
    // A unique key per upload so two files picked at once don't share a
    // progress bar. crypto.randomUUID is available in every browser this
    // app targets.
    const id = crypto.randomUUID()

    if (file.size > MAX_BYTES) {
      setPending((p) => [...p, { id, name: file.name, percent: 0, error: 'Larger than 50MB.' }])
      return
    }

    setPending((p) => [...p, { id, name: file.name, percent: 0 }])

    try {
      const { media: saved } = await mediaApi.upload(file, {
        title: file.name.replace(/\.[^.]+$/, ''), // filename without extension
        onProgress: (percent) =>
          setPending((p) => p.map((u) => (u.id === id ? { ...u, percent } : u))),
      })

      // Newest first, matching the order the API returns.
      setLibrary((l) => [saved, ...l])
      setPending((p) => p.filter((u) => u.id !== id))
      setSuccess(`${saved.resourceType === 'video' ? 'Video' : 'Photo'} uploaded. Post it when you're ready.`)
    } catch (e) {
      setPending((p) => p.map((u) => (u.id === id ? { ...u, error: apiError(e) } : u)))
    }
  }, [])

  const handleFiles = useCallback((files: FileList | null) => {
    if (!files?.length) return
    setError(null)
    // Sequential rather than Promise.all: uploading five videos at once on a
    // mobile connection makes all five slow and some of them time out.
    Array.from(files).reduce(
      (chain, file) => chain.then(() => uploadOne(file)),
      Promise.resolve()
    )
  }, [uploadOne])

  // --- Removing -----------------------------------------------------------

  async function handleDelete(asset: MediaAsset) {
    if (!confirm('Remove this file permanently? This also deletes it from storage.')) return
    setError(null)
    try {
      await mediaApi.remove(asset._id)
      setLibrary((l) => l.filter((m) => m._id !== asset._id))
      setSuccess('File removed.')
    } catch (e) {
      // The common case is a 409: it is still published somewhere.
      setError(apiError(e))
    }
  }

  async function handleUnpublish(asset: MediaAsset, target: MediaTarget) {
    setError(null)
    try {
      const { media: updated } = await mediaApi.unpublish(asset._id, target)
      setLibrary((l) => l.map((m) => (m._id === updated._id ? updated : m)))
      setSuccess(`Taken down from ${MEDIA_TARGET_LABELS[target]}.`)
    } catch (e) {
      setError(apiError(e))
    }
  }

  return (
    <section>
      {/* --- Drop zone ----------------------------------------------------- */}
      <div
        onDragOver={(e) => { e.preventDefault(); setDragging(true) }}
        onDragLeave={() => setDragging(false)}
        onDrop={(e) => {
          // Without preventDefault the browser navigates away to open the
          // dropped file, and the whole app disappears.
          e.preventDefault()
          setDragging(false)
          handleFiles(e.dataTransfer.files)
        }}
        className={`azy-grain relative overflow-hidden rounded-2xl border-2 border-dashed
          p-8 text-center transition-colors duration-200
          ${dragging
            ? 'border-azy-green bg-azy-green-soft'
            : 'border-line bg-paper-warm hover:border-line-strong'}`}
      >
        <motion.div
          animate={dragging ? { scale: 1.06 } : { scale: 1 }}
          transition={{ duration: 0.2, ease: EASE_OUT }}
          className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-2xl
            bg-paper text-azy-red shadow-[var(--shadow-soft)]"
        >
          <CloudUpload size={24} strokeWidth={1.6} />
        </motion.div>

        <p className="font-display text-lg text-ink">
          {dragging ? 'Drop to upload' : 'Upload a photo or video'}
        </p>
        <p className="mx-auto mt-1.5 max-w-sm text-[13px] leading-relaxed text-ink-muted">
          Drag files here, or choose them below. Your uploads stay private until
          you post them.
        </p>

        <input
          ref={fileInputRef}
          type="file"
          // The browser's own file picker filters to these, so a user cannot
          // easily pick something the server will reject.
          accept="image/*,video/*"
          multiple
          className="hidden"
          onChange={(e) => {
            handleFiles(e.target.files)
            // Reset, or picking the SAME file twice in a row fires no change
            // event the second time and nothing appears to happen.
            e.target.value = ''
          }}
        />

        <div className="mt-5 flex flex-wrap items-center justify-center gap-2">
          <Button onClick={() => fileInputRef.current?.click()}>
            <ImageIcon size={14} /> Choose files
          </Button>
        </div>

        <p className="mt-4 text-[11px] text-ink-faint">
          Photos and videos up to 50MB each
        </p>
      </div>

      {/* --- Upload progress ----------------------------------------------- */}
      <AnimatePresence>
        {pending.length > 0 && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: 'auto' }}
            exit={{ opacity: 0, height: 0 }}
            className="overflow-hidden"
          >
            <div className="mt-4 space-y-2">
              {pending.map((u) => (
                <div key={u.id} className="rounded-xl border border-line bg-paper px-4 py-3">
                  <div className="flex items-center justify-between gap-3">
                    <span className="truncate text-[13px] text-ink">{u.name}</span>
                    <span className={`shrink-0 text-[11px] ${u.error ? 'text-azy-red' : 'text-ink-faint'}`}>
                      {u.error ?? `${u.percent}%`}
                    </span>
                    {u.error && (
                      <IconButton
                        label="Dismiss"
                        onClick={() => setPending((p) => p.filter((x) => x.id !== u.id))}
                      >
                        <X size={14} />
                      </IconButton>
                    )}
                  </div>

                  {!u.error && (
                    <div className="mt-2 h-1 overflow-hidden rounded-full bg-paper-deep">
                      <motion.div
                        className="h-full rounded-full bg-azy-green"
                        // Animating width rather than setting it makes the bar
                        // glide between progress events instead of jumping.
                        animate={{ width: `${u.percent}%` }}
                        transition={{ duration: 0.25, ease: EASE_OUT }}
                      />
                    </div>
                  )}
                </div>
              ))}
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      <div className="mt-5">
        <ErrorNote message={error} />
        <SuccessNote message={success} onDone={() => setSuccess(null)} />
      </div>

      {/* --- The library --------------------------------------------------- */}
      <h3 className="mb-4 mt-7 flex items-baseline gap-2">
        <span className="font-display text-lg font-semibold text-ink">Your uploads</span>
        {library.length > 0 && (
          <span className="text-[12px] text-ink-faint">{library.length}</span>
        )}
      </h3>

      {loading ? (
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
          {[0, 1, 2, 3].map((i) => <Skeleton key={i} className="aspect-square" />)}
        </div>
      ) : library.length === 0 ? (
        <EmptyState
          icon={<Film size={20} />}
          title="Nothing uploaded yet"
          hint="Photos and videos you upload appear here. From here you can post them to Canverses, your portfolio, or Converse."
        />
      ) : (
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
          <AnimatePresence mode="popLayout">
            {library.map((asset) => (
              <motion.div
                key={asset._id}
                // `layout` makes the remaining tiles slide into the gap when
                // one is deleted, instead of snapping.
                layout
                initial={{ opacity: 0, scale: 0.92 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 0.92 }}
                transition={{ duration: 0.25, ease: EASE_OUT }}
                className="group relative overflow-hidden rounded-2xl border border-line bg-paper"
              >
                <div className="relative aspect-square overflow-hidden bg-paper-deep">
                  <MediaFrame
                    src={asset.url}
                    kind={asset.resourceType}
                    alt={asset.title || 'Uploaded media'}
                    className="h-full w-full transition-transform duration-500 group-hover:scale-105"
                    // Thumbnails show the first frame only. Clicking Post opens
                    // the full player — autoplaying a grid of videos would
                    // hammer both the CDN and the viewer's data bundle.
                    autoPlayMuted={false}
                  />
                  {asset.resourceType === 'video' && <PlayOverlay />}

                  {/* Format / duration chip */}
                  <div className="pointer-events-none absolute left-2 top-2 flex gap-1">
                    <span className="rounded-md bg-ink/60 px-1.5 py-0.5 text-[9px]
                      font-medium uppercase tracking-wide text-white backdrop-blur-sm">
                      {asset.resourceType === 'video'
                        ? formatDuration(asset.duration) || 'video'
                        : asset.format}
                    </span>
                  </div>

                  {/* Posted-state tick */}
                  {asset.isPosted && (
                    <div className="pointer-events-none absolute right-2 top-2 rounded-full
                      bg-azy-green p-1 text-white shadow-[var(--shadow-soft)]">
                      <CheckCircle2 size={13} />
                    </div>
                  )}
                </div>

                <div className="p-3">
                  <p className="truncate text-[12.5px] font-medium text-ink">
                    {asset.title || 'Untitled'}
                  </p>
                  <p className="mt-0.5 text-[10.5px] text-ink-faint">{formatBytes(asset.bytes)}</p>

                  {/* Where it has been posted, each with a take-down button. */}
                  {asset.postedTo.length > 0 && (
                    <div className="mt-2 flex flex-wrap gap-1">
                      {asset.postedTo.map((p) => (
                        <button
                          key={p.target}
                          onClick={() => handleUnpublish(asset, p.target)}
                          title={`Take down from ${MEDIA_TARGET_LABELS[p.target]}`}
                          className="inline-flex items-center gap-1 rounded-md bg-azy-green-soft
                            px-1.5 py-0.5 text-[9.5px] font-medium text-azy-green
                            transition-colors hover:bg-azy-red-soft hover:text-azy-red"
                        >
                          <Undo2 size={9} /> {MEDIA_TARGET_LABELS[p.target]}
                        </button>
                      ))}
                    </div>
                  )}

                  <div className="mt-3 flex items-center gap-1">
                    <Button
                      size="sm"
                      variant="ghost"
                      className="flex-1"
                      onClick={() => setPublishing(asset)}
                    >
                      <Send size={12} /> Post
                    </Button>
                    <IconButton
                      label="Delete file"
                      onClick={() => handleDelete(asset)}
                      className="hover:bg-azy-red-soft hover:text-azy-red"
                    >
                      <Trash2 size={14} />
                    </IconButton>
                  </div>
                </div>
              </motion.div>
            ))}
          </AnimatePresence>
        </div>
      )}

      {/* --- Post-it dialog ------------------------------------------------ */}
      <PublishDialog
        asset={publishing}
        isArtist={isArtist}
        onClose={() => setPublishing(null)}
        onPublished={(updated, message) => {
          setLibrary((l) => l.map((m) => (m._id === updated._id ? updated : m)))
          setPublishing(null)
          setSuccess(message)
        }}
      />
    </section>
  )
}

/* ===========================================================================
   The "post it" dialog.
   
   Each destination needs different fields, which is why this is a small form
   rather than three buttons: Converse needs words, a portfolio entry needs a
   title, and a Canverse needs neither.
   =========================================================================== */
function PublishDialog({
  asset, isArtist, onClose, onPublished,
}: {
  asset: MediaAsset | null
  isArtist: boolean
  onClose: () => void
  onPublished: (updated: MediaAsset, message: string) => void
}) {
  const [target, setTarget] = useState<MediaTarget>('converse')
  const [text, setText] = useState('')
  const [title, setTitle] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)

  // Reset every time a different file is opened, or the previous file's
  // caption would be sitting in the box.
  useEffect(() => {
    if (!asset) return
    setTarget(isArtist ? 'canverse' : 'converse')
    setText(asset.caption || '')
    setTitle(asset.title || '')
    setError(null)
  }, [asset, isArtist])

  if (!asset) return null

  // Destinations the current role is allowed to post to (SRS 2.2). The server
  // enforces this too — hiding an option is convenience, not security.
  const targets: { value: MediaTarget; label: string; hint: string }[] = [
    ...(isArtist
      ? [
          { value: 'canverse' as const, label: 'Canverses', hint: 'The shared gallery feed' },
          { value: 'portfolio' as const, label: 'My portfolio', hint: 'Your body of work' },
        ]
      : []),
    { value: 'converse' as const, label: 'Converse', hint: 'The conversation feed' },
  ]

  // Where each destination's text box ends up on the server.
  const alreadyPosted = asset.postedTo.some((p) => p.target === target)

  async function handlePublish() {
    if (!asset) return
    setBusy(true)
    setError(null)
    try {
      const { media: updated } = await mediaApi.publish(asset._id, {
        target,
        ...(target === 'converse' ? { content: text } : { caption: text }),
        ...(target === 'portfolio' ? { title: title || 'Untitled', description: text } : {}),
      })
      onPublished(updated, `Posted to ${MEDIA_TARGET_LABELS[target]}.`)
    } catch (e) {
      setError(apiError(e))
    } finally {
      setBusy(false)
    }
  }

  return (
    <Modal
      open={!!asset}
      onClose={onClose}
      title="Post this"
      subtitle="Choose where it should appear."
      wide
    >
      <ErrorNote message={error} />

      <div className="grid gap-5 sm:grid-cols-[180px_1fr]">
        {/* Preview — a real player for video, so you can check it before it
            goes out. */}
        <div className="overflow-hidden rounded-xl border border-line bg-paper-deep">
          <MediaFrame
            src={asset.url}
            kind={asset.resourceType}
            alt={asset.title}
            className="h-full max-h-56 w-full"
          />
        </div>

        <div>
          <p className="azy-eyebrow mb-2 text-ink-faint">Destination</p>
          <div className="mb-4 space-y-1.5">
            {targets.map((t) => (
              <button
                key={t.value}
                onClick={() => setTarget(t.value)}
                className={`flex w-full items-center justify-between rounded-xl border px-3.5 py-2.5
                  text-left transition-colors
                  ${target === t.value
                    ? 'border-azy-green bg-azy-green-soft'
                    : 'border-line hover:border-line-strong'}`}
              >
                <span>
                  <span className="block text-[13px] font-medium text-ink">{t.label}</span>
                  <span className="block text-[11px] text-ink-muted">{t.hint}</span>
                </span>
                {asset.postedTo.some((p) => p.target === t.value) && (
                  <CheckCircle2 size={15} className="shrink-0 text-azy-green" />
                )}
              </button>
            ))}
          </div>

          {target === 'portfolio' && (
            <Field label="Title">
              <input
                className={inputClass}
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="Name of the work"
                maxLength={120}
              />
            </Field>
          )}

          <Field
            label={target === 'converse' ? 'Say something' : 'Caption'}
            hint={target === 'converse' ? 'Required — a Converse post needs words.' : 'Optional.'}
          >
            <textarea
              className={inputClass}
              rows={3}
              value={text}
              onChange={(e) => setText(e.target.value)}
              maxLength={target === 'converse' ? 800 : 400}
              placeholder={
                target === 'converse'
                  ? 'What is this about?'
                  : 'A line about this piece…'
              }
            />
          </Field>

          <div className="mt-1 flex items-center justify-end gap-2">
            <Button variant="quiet" onClick={onClose}>Cancel</Button>
            <Button
              variant="accent"
              loading={busy}
              // Converse genuinely requires text, and re-posting the same file
              // to the same place returns a 409 — so block both here rather
              // than letting the user discover it from an error strip.
              disabled={alreadyPosted || (target === 'converse' && !text.trim())}
              onClick={handlePublish}
            >
              <Send size={13} />
              {alreadyPosted ? 'Already posted' : 'Post it'}
            </Button>
          </div>
        </div>
      </div>
    </Modal>
  )
}
