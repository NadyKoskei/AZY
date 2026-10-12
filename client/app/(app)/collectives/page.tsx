// app/(app)/collectives/page.tsx  ->  /collectives
// FR-06 / UC-05 — the shared collectives directory.
//
// WHO CAN DO WHAT HERE (SRS 2.2):
//   Browse ......... every role, identical view.
//   Create ......... every role. FR-06 says "Any user can create a Collective
//                    and becomes its admin", so there is deliberately NO role
//                    gate on the "New collective" button. The backend agrees —
//                    collectiveRoutes.js has no checkRole() on POST.
//   Join ........... Artists only, and that happens on the detail page.

'use client'

import { useEffect, useState } from 'react'
import { MapPin, Plus, Users } from 'lucide-react'
import { apiError, collectives as collectivesApi, fieldErrors } from '@/lib/api'
import {
  Badge, Button, Card, EmptyState, ErrorNote, Field, ImageBox, Modal,
  PageHeader, Spinner, inputClass,
} from '@/app/components/ui'
import MediaPicker from '@/app/components/media/MediaPicker'
import type { Collective } from '@/types'

// ownerId arrives populated ({ _id, name }) from the list endpoint, but the type
// allows a bare id string too. This keeps every read of it safe.
function ownerName(c: Collective): string {
  return typeof c.ownerId === 'object' && c.ownerId ? c.ownerId.name : 'Unknown'
}

export default function CollectivesPage() {
  const [collectives, setCollectives] = useState<Collective[]>([])
  const [query, setQuery] = useState('')
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [modalOpen, setModalOpen] = useState(false)

  // Debounced search: wait 350ms after the last keystroke before calling the
  // API, so typing "Nairobi" fires one request instead of seven.
  useEffect(() => {
    const timer = setTimeout(() => {
      setLoading(true)
      collectivesApi.list(query.trim() || undefined)
        .then((r) => setCollectives(r.collectives))
        .catch((err) => setError(apiError(err)))
        .finally(() => setLoading(false))
    }, 350)

    return () => clearTimeout(timer) // cancel the pending call if they keep typing
  }, [query])

  return (
    <>
      <PageHeader
        eyebrow="Collectives"
        title="Creative groups"
        subtitle="Studios, crews and artist groups across Kenya. Create your own, or ask to join one."
        action={
          <Button onClick={() => setModalOpen(true)}>
            <Plus size={14} /> New collective
          </Button>
        }
      />

      <ErrorNote message={error} />

      {/* --- Filter box (FR-13-style keyword match on name) ------------------ */}
      <input
        value={query}
        onChange={(e) => setQuery(e.target.value)}
        placeholder="Search collectives by name…"
        className={`${inputClass} mb-5`}
      />

      {loading ? (
        <Spinner label="Loading collectives" />
      ) : collectives.length === 0 ? (
        <EmptyState
          title={query ? 'No collectives match that' : 'No collectives yet'}
          hint={query
            ? 'Try a shorter word — the search matches part of the name.'
            : 'Be the first. Whoever creates a collective becomes its admin.'}
          action={!query && <Button onClick={() => setModalOpen(true)}>Create a collective</Button>}
        />
      ) : (
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {collectives.map((c) => (
            <Card key={c._id} as="link" href={`/collectives/${c._id}`} className="overflow-hidden">
              {/* logoUrl is a Cloudinary URL the creator picked from their
                  upload library. When it is empty, ImageBox draws a
                  tinted tile whenever the link is missing or broken. */}
              <ImageBox src={c.logoUrl} alt={c.name} tint="green"
                className="h-28 w-full" label="Collective logo" />

              <div className="p-3.5">
                <div className="mb-2 flex flex-wrap items-center gap-1.5">
                  {c.category && <Badge tone="gold">{c.category}</Badge>}
                  {/* "isMine" is set by the API per viewer — it means you are
                      this collective's admin. */}
                  {c.isMine && <Badge tone="red">You admin this</Badge>}
                </div>

                <p className="font-display text-[15px] font-semibold leading-snug text-[var(--text-primary)]">
                  {c.name}
                </p>

                {c.description && (
                  <p className="mt-1.5 line-clamp-2 text-[12.5px] leading-relaxed text-[var(--text-secondary)]">
                    {c.description}
                  </p>
                )}

                <div className="mt-2.5 flex flex-wrap items-center gap-3 text-[11px] text-[var(--text-muted)]">
                  <span className="flex items-center gap-1">
                    <Users size={11} /> {c.memberCount ?? 0} member{c.memberCount === 1 ? '' : 's'}
                  </span>
                  {c.location && (
                    <span className="flex items-center gap-1"><MapPin size={11} /> {c.location}</span>
                  )}
                </div>

                <p className="mt-2 text-[11px] text-[var(--text-muted)]">
                  Admin: {ownerName(c)}
                </p>
              </div>
            </Card>
          ))}
        </div>
      )}

      <CollectiveModal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        // Put the new collective at the top of the list without re-fetching.
        onCreated={(c) => setCollectives((prev) => [{ ...c, memberCount: 0, isMine: true }, ...prev])}
      />
    </>
  )
}

// --- Create form (FR-06) --------------------------------------------------
// Open to every role. The creator becomes the collective's admin server-side
// (collectiveController.createCollective sets ownerId from the JWT, never from
// the request body — so a client cannot create a collective "owned" by someone
// else).
function CollectiveModal({
  open, onClose, onCreated,
}: {
  open: boolean
  onClose: () => void
  onCreated: (c: Collective) => void
}) {
  const empty = { name: '', category: '', location: '', description: '', logoUrl: '' }
  const [form, setForm] = useState(empty)
  const [saving, setSaving] = useState(false)
  const [errors, setErrors] = useState<Record<string, string>>({})
  const [error, setError] = useState<string | null>(null)

  const set = (key: keyof typeof form) =>
    (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) =>
      setForm((f) => ({ ...f, [key]: e.target.value }))

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    setSaving(true)
    setError(null)
    setErrors({})
    try {
      const { collective } = await collectivesApi.create(form)
      onCreated(collective)
      setForm(empty)
      onClose()
    } catch (err) {
      // fieldErrors() surfaces express-validator's per-field messages so each
      // input can show its own problem; apiError() is the fallback banner.
      setErrors(fieldErrors(err))
      setError(apiError(err))
    } finally {
      setSaving(false)
    }
  }

  return (
    <Modal open={open} onClose={onClose} title="Create a collective">
      <form onSubmit={handleSubmit}>
        <ErrorNote message={error} />

        <p className="mb-4 rounded-lg bg-[var(--surface-cream)] px-3 py-2 text-[12px]
          leading-relaxed text-[var(--text-secondary)]">
          You will become this collective&apos;s admin — you can post its events and
          approve members who ask to join.
        </p>

        <Field label="Name" error={errors.name}>
          <input value={form.name} onChange={set('name')} className={inputClass}
            placeholder="e.g. Kibera Print Collective" />
        </Field>

        <Field label="Category" error={errors.category} hint="Optional — e.g. Printmaking, Music, Film.">
          <input value={form.category} onChange={set('category')} className={inputClass}
            placeholder="Printmaking" />
        </Field>

        <Field label="Location" error={errors.location} hint="Optional — town or neighbourhood.">
          <input value={form.location} onChange={set('location')} className={inputClass}
            placeholder="Nairobi" />
        </Field>

        {/* Picked from your own uploads rather than pasted — see
            components/media/MediaPicker.tsx. */}
        <MediaPicker
          label="Logo"
          accept="image"
          value={form.logoUrl}
          onChange={(url) => setForm((f) => ({ ...f, logoUrl: url }))}
          hint="Optional. Shown on the collective card."
        />

        <Field label="About" error={errors.description}>
          <textarea value={form.description} onChange={set('description')} rows={4} maxLength={800}
            className={`${inputClass} resize-none`}
            placeholder="What the collective does, who it's for…" />
        </Field>

        <Button type="submit" variant="accent" loading={saving}
          disabled={!form.name.trim()} className="w-full">
          Create collective
        </Button>
      </form>
    </Modal>
  )
}
