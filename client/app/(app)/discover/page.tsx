// app/(app)/discover/page.tsx  ->  /discover
// FR-20 / UC-15 — the curated educational section.
//
// The mirror image of Canverses: this is the only section where content is
// editorial. Everyone reads it; only Admin writes it (SRS 2.2). So the "New
// article" button and the delete controls are gated on canEditDiscover.

'use client'

import { useEffect, useState } from 'react'
import { BookOpen, Plus, Trash2, X } from 'lucide-react'
import { apiError, discover, fieldErrors } from '@/lib/api'
import { useSession } from '@/lib/useSession'
import {
  Badge, Button, Card, EmptyState, ErrorNote, Field, ImageBox, Modal,
  PageHeader, Spinner, inputClass,
} from '@/app/components/ui'
import MediaPicker from '@/app/components/media/MediaPicker'
import { DISCOVER_CATEGORIES, type DiscoverEntry } from '@/types'

export default function DiscoverPage() {
  const { canEditDiscover } = useSession()

  const [entries, setEntries] = useState<DiscoverEntry[]>([])
  const [category, setCategory] = useState('')
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [modalOpen, setModalOpen] = useState(false)

  // The article currently expanded for reading. null = showing the grid.
  const [reading, setReading] = useState<DiscoverEntry | null>(null)

  // Re-fetch whenever the category filter changes.
  // The work sits in an inner async function because React does not allow state
  // to be set synchronously in an effect body — see the same note in
  // app/(app)/events/page.tsx.
  useEffect(() => {
    const run = async () => {
      setLoading(true)
      try {
        const r = await discover.list(category || undefined)
        setEntries(r.entries)
      } catch (err) {
        setError(apiError(err))
      } finally {
        setLoading(false)
      }
    }
    run()
  }, [category])

  async function handleDelete(id: string) {
    if (!confirm('Delete this article?')) return
    try {
      await discover.remove(id)
      setEntries((prev) => prev.filter((e) => e._id !== id))
      setReading(null)
    } catch (err) {
      setError(apiError(err))
    }
  }

  // --- Reading view --------------------------------------------------------
  if (reading) {
    return (
      <>
        <button onClick={() => setReading(null)}
          className="mb-5 inline-flex items-center gap-1.5 text-[12px] text-[var(--text-secondary)]
            transition-colors hover:text-[var(--text-primary)]">
          <X size={13} /> Close article
        </button>

        <article>
          <Badge tone="red">{reading.category}</Badge>

          <h1 className="font-display mt-2.5 text-2xl font-semibold leading-tight
            text-[var(--text-primary)] md:text-3xl">
            {reading.title}
          </h1>

          <p className="mt-1.5 text-[12px] text-[var(--text-muted)]">
            By {reading.createdBy?.name ?? 'AZY'} ·{' '}
            {new Date(reading.createdAt).toLocaleDateString('en-KE', {
              day: 'numeric', month: 'long', year: 'numeric',
            })}
          </p>

          {/* Optional hero image, uploaded via the media library. */}
          <ImageBox src={reading.imageUrl} alt={reading.title} tint="red"
            className="mt-4 h-52 w-full rounded-xl md:h-72" label="Article image" />

          {/* whitespace-pre-wrap preserves the paragraph breaks the admin typed.
              The body is plain text, not HTML — rendering user HTML would open
              an XSS hole. */}
          <p className="mt-5 whitespace-pre-wrap text-[14px] leading-[1.75]
            text-[var(--text-secondary)]">
            {reading.body}
          </p>

          {canEditDiscover && (
            <Button variant="danger" onClick={() => handleDelete(reading._id)} className="mt-6">
              <Trash2 size={13} /> Delete article
            </Button>
          )}
        </article>
      </>
    )
  }

  // --- Grid view -----------------------------------------------------------
  return (
    <>
      <PageHeader
        eyebrow="Discover"
        title="Learn the craft"
        subtitle="Curated writing on technique, Kenyan art history, and building a creative career."
        action={
          canEditDiscover && (
            <Button onClick={() => setModalOpen(true)}>
              <Plus size={14} /> New article
            </Button>
          )
        }
      />

      <ErrorNote message={error} />

      {/* Category chips — visible to every role. */}
      <div className="mb-5 flex flex-wrap gap-1.5">
        <CategoryChip label="All" active={!category} onClick={() => setCategory('')} />
        {DISCOVER_CATEGORIES.map((c) => (
          <CategoryChip key={c} label={c} active={category === c} onClick={() => setCategory(c)} />
        ))}
      </div>

      {loading ? (
        <Spinner label="Loading articles" />
      ) : entries.length === 0 ? (
        <EmptyState
          title="Nothing here yet"
          hint={canEditDiscover
            ? 'Write the first article — it appears for every user on the platform.'
            : 'The AZY team is still writing this section. Check back soon.'}
        />
      ) : (
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {entries.map((entry) => (
            <Card key={entry._id} className="overflow-hidden">
              <button onClick={() => setReading(entry)} className="block w-full text-left">
                <ImageBox src={entry.imageUrl} alt={entry.title} tint="red"
                  className="h-32 w-full" label="Article image" />

                <div className="p-3.5">
                  <Badge tone="red">{entry.category}</Badge>

                  <p className="font-display mt-2 text-[15px] font-semibold leading-snug
                    text-[var(--text-primary)]">
                    {entry.title}
                  </p>

                  {/* line-clamp gives every card the same height regardless of
                      how long the article is. */}
                  <p className="mt-1.5 line-clamp-2 text-[12.5px] leading-relaxed
                    text-[var(--text-secondary)]">
                    {entry.body}
                  </p>

                  <p className="mt-2.5 flex items-center gap-1 text-[11px] text-[var(--azy-red)]">
                    <BookOpen size={11} /> Read
                  </p>
                </div>
              </button>
            </Card>
          ))}
        </div>
      )}

      <ArticleModal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        onCreated={(entry) => setEntries((prev) => [entry, ...prev])}
      />
    </>
  )
}

function CategoryChip({ label, active, onClick }: { label: string; active: boolean; onClick: () => void }) {
  return (
    <button onClick={onClick}
      className={`rounded-full border px-3 py-1 text-[12px] transition-colors
        ${active
          ? 'border-[var(--azy-red)] bg-[var(--surface-red-tint)] font-medium text-[var(--azy-red-dark)]'
          : 'border-[var(--border-subtle)] text-[var(--text-secondary)] hover:border-[var(--text-muted)]'}`}>
      {label}
    </button>
  )
}

// --- Admin-only article editor (FR-20) ------------------------------------
function ArticleModal({
  open, onClose, onCreated,
}: {
  open: boolean
  onClose: () => void
  onCreated: (e: DiscoverEntry) => void
}) {
  const [form, setForm] = useState({
    title: '', category: DISCOVER_CATEGORIES[0] as string, body: '', imageUrl: '',
  })
  const [saving, setSaving] = useState(false)
  const [errors, setErrors] = useState<Record<string, string>>({})
  const [error, setError] = useState<string | null>(null)

  const set = (key: keyof typeof form) =>
    (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) =>
      setForm((f) => ({ ...f, [key]: e.target.value }))

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    setSaving(true)
    setError(null)
    setErrors({})
    try {
      const { entry } = await discover.create(form)
      onCreated(entry)
      setForm({ title: '', category: DISCOVER_CATEGORIES[0], body: '', imageUrl: '' })
      onClose()
    } catch (err) {
      setErrors(fieldErrors(err))
      setError(apiError(err))
    } finally {
      setSaving(false)
    }
  }

  return (
    <Modal open={open} onClose={onClose} title="New Discover article">
      <form onSubmit={handleSubmit}>
        <ErrorNote message={error} />

        <Field label="Title" error={errors.title}>
          <input value={form.title} onChange={set('title')} className={inputClass}
            placeholder="e.g. Reading a Canvas: Where to Start" />
        </Field>

        <Field label="Category">
          <select value={form.category} onChange={set('category')} className={inputClass}>
            {DISCOVER_CATEGORIES.map((c) => <option key={c} value={c}>{c}</option>)}
          </select>
        </Field>

        {/* Picked from your own uploads rather than pasted — see
            components/media/MediaPicker.tsx. */}
        <MediaPicker
          label="Hero image"
          accept="image"
          value={form.imageUrl}
          onChange={(url) => setForm((f) => ({ ...f, imageUrl: url }))}
          hint="Optional. Shown at the top of the article card."
        />

        <Field label="Article" error={errors.body} hint="Plain text. Blank lines become paragraphs.">
          <textarea value={form.body} onChange={set('body')} rows={7} maxLength={8000}
            className={`${inputClass} resize-none`} />
        </Field>

        <Button type="submit" loading={saving}
          disabled={!form.title.trim() || !form.body.trim()} className="w-full">
          Publish article
        </Button>
      </form>
    </Modal>
  )
}
