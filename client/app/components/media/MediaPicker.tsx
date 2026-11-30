// app/components/media/MediaPicker.tsx
// A form control that replaces the old "paste an image link" text boxes.
//
// Before Cloudinary, every form that wanted a picture asked the user to find a
// URL somewhere else on the internet and paste it in — which meant most forms
// got left empty, and the ones that were filled in broke whenever the other
// site deleted the file. Now the user picks from media they have already
// uploaded, or uploads a new file right here without leaving the form.

'use client'

import { useCallback, useEffect, useRef, useState } from 'react'
import { AnimatePresence, motion } from 'motion/react'
import { CloudUpload, ImagePlus, Loader2, X } from 'lucide-react'
import { media as mediaApi, apiError } from '@/lib/api'
import type { MediaAsset, MediaKind } from '@/types'
import { EASE_OUT, MediaFrame, PlayOverlay, Skeleton } from '@/app/components/ui'

export default function MediaPicker({
  value, onChange, accept = 'both', label = 'Media', hint,
}: {
  /** The currently chosen URL, or '' for none. */
  value: string
  /** Called with the chosen URL and what kind of file it is. */
  onChange: (url: string, kind: MediaKind) => void
  /** Restrict to photos only — used for avatars and cover images. */
  accept?: 'image' | 'both'
  label?: string
  hint?: string
}) {
  const [open, setOpen] = useState(false)
  const [library, setLibrary] = useState<MediaAsset[]>([])
  const [loading, setLoading] = useState(false)
  const [uploading, setUploading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const fileInputRef = useRef<HTMLInputElement>(null)

  // Fetch lazily — there is no reason to load somebody's whole media library
  // on every form that merely *could* attach a picture.
  const loadLibrary = useCallback(() => {
    setLoading(true)
    mediaApi.mine()
      .then((r) => setLibrary(
        accept === 'image' ? r.media.filter((m) => m.resourceType === 'image') : r.media
      ))
      .catch((e) => setError(apiError(e)))
      .finally(() => setLoading(false))
  }, [accept])

  useEffect(() => { if (open) loadLibrary() }, [open, loadLibrary])

  async function handleUpload(file: File) {
    setUploading(true)
    setError(null)
    try {
      const { media: saved } = await mediaApi.upload(file, {
        title: file.name.replace(/\.[^.]+$/, ''),
      })
      setLibrary((l) => [saved, ...l])
      // Select it straight away — someone who uploads inside a picker has
      // already decided they want this file.
      onChange(saved.url, saved.resourceType)
      setOpen(false)
    } catch (e) {
      setError(apiError(e))
    } finally {
      setUploading(false)
    }
  }

  // What the chosen item actually is, so the preview renders a video as a
  // video. Falls back to 'image' for URLs saved before the library existed.
  const selected = library.find((m) => m.url === value)
  const selectedKind: MediaKind = selected?.resourceType ?? 'image'

  return (
    <div className="mb-4">
      <span className="mb-1.5 block text-[13px] font-medium text-ink">{label}</span>

      {value ? (
        // --- Something is chosen: show it with a remove button -------------
        <div className="relative overflow-hidden rounded-xl border border-line bg-paper-deep">
          <MediaFrame src={value} kind={selectedKind} alt="" className="h-36 w-full" />
          <button
            type="button"
            onClick={() => onChange('', 'image')}
            aria-label="Remove media"
            className="absolute right-2 top-2 rounded-full bg-ink/65 p-1.5 text-white
              backdrop-blur-sm transition-colors hover:bg-ink"
          >
            <X size={13} />
          </button>
          <button
            type="button"
            onClick={() => setOpen(true)}
            className="absolute bottom-2 right-2 rounded-lg bg-paper/90 px-2.5 py-1
              text-[11px] font-medium text-ink backdrop-blur-sm transition-colors hover:bg-paper"
          >
            Change
          </button>
        </div>
      ) : (
        // --- Nothing chosen: the invitation -------------------------------
        <button
          type="button"
          onClick={() => setOpen(true)}
          className="flex w-full items-center justify-center gap-2 rounded-xl border
            border-dashed border-line bg-paper-warm px-4 py-6 text-[13px] text-ink-muted
            transition-colors hover:border-azy-green hover:bg-azy-green-soft hover:text-azy-green"
        >
          <ImagePlus size={16} />
          Choose {accept === 'image' ? 'a photo' : 'a photo or video'}
        </button>
      )}

      {hint && <span className="mt-1.5 block text-[11px] text-ink-faint">{hint}</span>}
      {error && <span className="mt-1.5 block text-[11px] text-azy-red">{error}</span>}

      {/* --- The picker sheet ----------------------------------------------
          Deliberately NOT the shared <Modal>: this is often opened from
          inside another modal (Edit profile), and nesting two dialogs that
          each lock body scroll leaves the page stuck when the inner one
          closes. This one is self-contained. */}
      <AnimatePresence>
        {open && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setOpen(false)}
            className="fixed inset-0 z-[60] flex items-end justify-center bg-ink/50
              p-0 backdrop-blur-[3px] sm:items-center sm:p-4"
          >
            <motion.div
              initial={{ y: 40, opacity: 0 }}
              animate={{ y: 0, opacity: 1 }}
              exit={{ y: 24, opacity: 0 }}
              transition={{ duration: 0.25, ease: EASE_OUT }}
              onClick={(e) => e.stopPropagation()}
              className="max-h-[80vh] w-full max-w-lg overflow-y-auto rounded-t-2xl border
                border-line bg-paper p-5 shadow-[var(--shadow-float)] sm:rounded-2xl"
            >
              <div className="mb-4 flex items-center justify-between">
                <h3 className="font-display text-lg font-semibold text-ink">Your uploads</h3>
                <button type="button" onClick={() => setOpen(false)} aria-label="Close"
                  className="text-ink-muted hover:text-ink">
                  <X size={17} />
                </button>
              </div>

              {/* Upload a new file without leaving the form. */}
              <input
                ref={fileInputRef}
                type="file"
                accept={accept === 'image' ? 'image/*' : 'image/*,video/*'}
                className="hidden"
                onChange={(e) => {
                  const f = e.target.files?.[0]
                  if (f) handleUpload(f)
                  e.target.value = '' // so the same file can be picked twice
                }}
              />
              <button
                type="button"
                disabled={uploading}
                onClick={() => fileInputRef.current?.click()}
                className="mb-4 flex w-full items-center justify-center gap-2 rounded-xl
                  border border-dashed border-line bg-paper-warm px-4 py-3 text-[13px]
                  text-ink-muted transition-colors hover:border-azy-green
                  hover:text-azy-green disabled:opacity-60"
              >
                {uploading
                  ? <><Loader2 size={15} className="animate-spin" /> Uploading…</>
                  : <><CloudUpload size={15} /> Upload a new file</>}
              </button>

              {loading ? (
                <div className="grid grid-cols-3 gap-2">
                  {[0, 1, 2, 3, 4, 5].map((i) => <Skeleton key={i} className="aspect-square" />)}
                </div>
              ) : library.length === 0 ? (
                <p className="py-8 text-center text-[13px] text-ink-muted">
                  Nothing uploaded yet. Use the button above, or the Upload section
                  on your profile.
                </p>
              ) : (
                <div className="grid grid-cols-3 gap-2">
                  {library.map((m) => (
                    <button
                      key={m._id}
                      type="button"
                      onClick={() => { onChange(m.url, m.resourceType); setOpen(false) }}
                      className={`group relative aspect-square overflow-hidden rounded-xl border-2
                        transition-colors
                        ${m.url === value ? 'border-azy-green' : 'border-transparent hover:border-line-strong'}`}
                    >
                      <MediaFrame src={m.url} kind={m.resourceType} alt={m.title}
                        className="h-full w-full" />
                      {m.resourceType === 'video' && <PlayOverlay />}
                    </button>
                  ))}
                </div>
              )}
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  )
}
