// app/(app)/events/page.tsx  ->  /events
// FR-09, FR-10 / UC-08 — the ONE shared events page.
//
// THE SRS 2.2 POINT, CONCRETELY:
// Events are *created* on behalf of a specific collective or space, but they all
// land on this single page that every role reads. There is no "my collective's
// events page" — there is this page, and each event says who it came from.
//
// WHO CAN POST (enforced twice, deliberately):
//   Frontend .. useSession().canPostEvent hides the button for other roles.
//   Backend ... eventRoutes.js runs checkRole('collective','space'), AND
//               eventController re-checks that you own the specific entity you
//               are posting for. Hiding a button is not security — the second
//               check is what actually stops one collective posting as another.
//
// FR-10: creating an event notifies every follower of that collective/space.
// That happens server-side in eventController (notifyMany), so there is nothing
// to do here beyond posting the event.

'use client'

import Link from 'next/link'
import { useEffect, useState } from 'react'
import { Building2, Calendar, MapPin, Plus, Trash2, Users } from 'lucide-react'
import { apiError, events as eventsApi, fieldErrors, users as usersApi } from '@/lib/api'
import { useSession } from '@/lib/useSession'
import {
  Badge, Button, Card, EmptyState, ErrorNote, Field, ImageBox, Modal,
  PageHeader, Spinner, SuccessNote, formatEventDate, inputClass,
} from '@/app/components/ui'
import MediaPicker from '@/app/components/media/MediaPicker'
import type { Collective, Event, Space } from '@/types'

type Scope = 'upcoming' | 'past'

export default function EventsPage() {
  const { user, canPostEvent } = useSession()

  const [events, setEvents] = useState<Event[]>([])
  const [scope, setScope] = useState<Scope>('upcoming')
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [notice, setNotice] = useState<string | null>(null)
  const [modalOpen, setModalOpen] = useState(false)

  // The entities this user may post on behalf of. Empty for most roles, which
  // is why the modal explains itself rather than showing an empty dropdown.
  const [myCollectives, setMyCollectives] = useState<Collective[]>([])
  const [mySpaces, setMySpaces] = useState<Space[]>([])

  useEffect(() => {
    // The fetch lives in an inner async function rather than straight in the
    // effect body. React discourages updating state synchronously inside an
    // effect (it forces an extra render pass), and the react-hooks lint rule
    // enforces that — so `setLoading(true)` has to sit behind a function call.
    // This same shape is used in every page that loads on mount.
    const run = async () => {
      setLoading(true)
      try {
        const r = await eventsApi.list(scope)
        setEvents(r.events)
      } catch (err) {
        setError(apiError(err))
      } finally {
        setLoading(false)
      }
    }
    run()
  }, [scope])

  // Fetch what this user owns, but only if they could post an event at all.
  // GET /api/users/:id already returns ownedCollectives and ownedSpaces, so this
  // needs no extra endpoint.
  useEffect(() => {
    if (!user || !canPostEvent) return
    usersApi.get(user.id)
      .then((r) => {
        setMyCollectives(r.ownedCollectives)
        setMySpaces(r.ownedSpaces)
      })
      .catch(() => {}) // non-fatal: the modal will just say there's nothing to post for
  }, [user, canPostEvent])

  async function handleDelete(id: string) {
    if (!confirm('Delete this event?')) return
    try {
      await eventsApi.remove(id)
      setEvents((prev) => prev.filter((e) => e._id !== id))
      setNotice('Event deleted.')
    } catch (err) {
      setError(apiError(err))
    }
  }

  return (
    <>
      <PageHeader
        eyebrow="Events"
        title="What's on"
        subtitle="Exhibitions, workshops and openings posted by collectives and creative spaces."
        action={
          canPostEvent && (
            <Button onClick={() => setModalOpen(true)}>
              <Plus size={14} /> Post an event
            </Button>
          )
        }
      />

      <ErrorNote message={error} />
      <SuccessNote message={notice} onDone={() => setNotice(null)} />

      {/* --- Upcoming / Past toggle ---------------------------------------- */}
      <div className="mb-5 flex gap-1.5">
        {(['upcoming', 'past'] as Scope[]).map((s) => (
          <button
            key={s}
            onClick={() => setScope(s)}
            className={`rounded-full border px-3.5 py-1 text-[12px] capitalize transition-colors
              ${scope === s
                ? 'border-[var(--azy-red)] bg-[var(--surface-red-tint)] font-medium text-[var(--azy-red-dark)]'
                : 'border-[var(--border-subtle)] text-[var(--text-secondary)] hover:border-[var(--text-muted)]'}`}
          >
            {s}
          </button>
        ))}
      </div>

      {loading ? (
        <Spinner label="Loading events" />
      ) : events.length === 0 ? (
        <EmptyState
          title={scope === 'upcoming' ? 'Nothing scheduled yet' : 'No past events'}
          hint={canPostEvent
            ? 'Post one for your collective or space — everyone following it gets notified.'
            : 'Collectives and creative spaces post events here (FR-09). Follow the ones you like to be notified.'}
        />
      ) : (
        <div className="flex flex-col gap-3">
          {events.map((e) => (
            <Card key={e._id} className="flex flex-col gap-4 p-4 sm:flex-row">
              {/* Optional poster, uploaded via the media library. */}
              <ImageBox src={e.imageUrl} alt={e.title} tint="red"
                className="h-32 w-full shrink-0 rounded-lg sm:h-24 sm:w-32" label="Poster" />

              <div className="min-w-0 flex-1">
                <div className="mb-1.5 flex flex-wrap items-center gap-1.5">
                  {/* WHICH ENTITY THIS EVENT BELONGS TO — the "tied to their
                      specific collective/space" part of FR-09. */}
                  {e.creatorType === 'collective' && e.collectiveId && (
                    <Link href={`/collectives/${e.collectiveId._id}`}>
                      <Badge tone="gold">
                        <span className="inline-flex items-center gap-1">
                          <Users size={9} /> {e.collectiveId.name}
                        </span>
                      </Badge>
                    </Link>
                  )}
                  {e.creatorType === 'space' && e.spaceId && (
                    <Badge tone="green">
                      <span className="inline-flex items-center gap-1">
                        <Building2 size={9} /> {e.spaceId.name}
                      </span>
                    </Badge>
                  )}
                  {e.isMine && <Badge tone="red">Yours</Badge>}
                </div>

                <p className="font-display text-[16px] font-semibold leading-snug text-[var(--text-primary)]">
                  {e.title}
                </p>

                <div className="mt-2 flex flex-wrap items-center gap-3 text-[12px] text-[var(--text-secondary)]">
                  <span className="flex items-center gap-1.5">
                    <Calendar size={12} className="text-[var(--azy-red)]" />
                    {formatEventDate(e.date)}
                  </span>
                  {e.location && (
                    <span className="flex items-center gap-1.5"><MapPin size={12} /> {e.location}</span>
                  )}
                </div>

                {e.description && (
                  <p className="mt-2.5 line-clamp-3 whitespace-pre-wrap text-[13px] leading-relaxed
                    text-[var(--text-secondary)]">
                    {e.description}
                  </p>
                )}

                {/* Only the creator (or an admin) sees this — the API also
                    re-checks ownership before deleting. */}
                {e.isMine && (
                  <Button variant="danger" onClick={() => handleDelete(e._id)} className="mt-3">
                    <Trash2 size={12} /> Delete
                  </Button>
                )}
              </div>
            </Card>
          ))}
        </div>
      )}

      <EventModal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        collectives={myCollectives}
        spaces={mySpaces}
        onCreated={() => {
          // Re-fetch instead of prepending: a new event may belong in "past" or
          // sit anywhere in the date-sorted list, so splicing it in by hand
          // would put it in the wrong place.
          setScope('upcoming')
          setNotice('Event posted — followers have been notified.')
          eventsApi.list('upcoming').then((r) => setEvents(r.events)).catch(() => {})
        }}
      />
    </>
  )
}

// --- Create form: Collective / Space accounts only (FR-09) ----------------
function EventModal({
  open, onClose, collectives, spaces, onCreated,
}: {
  open: boolean
  onClose: () => void
  collectives: Collective[]
  spaces: Space[]
  onCreated: () => void
}) {
  // The dropdown lists everything the user owns, tagged with its type, so one
  // control covers both cases instead of a type radio plus two dropdowns.
  const options = [
    ...collectives.map((c) => ({ value: `collective:${c._id}`, label: `${c.name} (collective)` })),
    ...spaces.map((s) => ({ value: `space:${s._id}`, label: `${s.name} (space)` })),
  ]

  const empty = { entity: '', title: '', date: '', location: '', description: '', imageUrl: '' }
  const [form, setForm] = useState(empty)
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
      // Split "collective:abc123" back into the two fields the API expects.
      const [creatorType, entityId] = form.entity.split(':')

      await eventsApi.create({
        creatorType,
        // Send only the id field matching creatorType — the validator requires
        // whichever one the type names, and ignores the other.
        ...(creatorType === 'collective' ? { collectiveId: entityId } : { spaceId: entityId }),
        title: form.title,
        // <input type="datetime-local"> gives "2026-03-01T18:30" with no zone.
        // Converting through Date gives the ISO-8601 string the API validates.
        date: new Date(form.date).toISOString(),
        location: form.location,
        description: form.description,
        imageUrl: form.imageUrl,
      })

      onCreated()
      setForm(empty)
      onClose()
    } catch (err) {
      setErrors(fieldErrors(err))
      setError(apiError(err))
    } finally {
      setSaving(false)
    }
  }

  // Nothing to post for yet — say so plainly and link to the fix, rather than
  // showing a form that cannot be submitted.
  if (options.length === 0) {
    return (
      <Modal open={open} onClose={onClose} title="Post an event">
        <p className="mb-4 text-[13px] leading-relaxed text-[var(--text-secondary)]">
          An event has to belong to a collective or a creative space you own — that
          is what FR-09 means by an event being tied to a specific entity.
        </p>
        <div className="flex flex-col gap-2">
          <Link href="/collectives" onClick={onClose}>
            <Button variant="ghost" className="w-full"><Users size={13} /> Create a collective</Button>
          </Link>
          <Link href="/spaces" onClick={onClose}>
            <Button variant="ghost" className="w-full"><Building2 size={13} /> List a creative space</Button>
          </Link>
        </div>
      </Modal>
    )
  }

  return (
    <Modal open={open} onClose={onClose} title="Post an event">
      <form onSubmit={handleSubmit}>
        <ErrorNote message={error} />

        <Field label="Posting as" error={errors.collectiveId || errors.spaceId}
          hint="Followers of this collective/space get notified (FR-10).">
          <select value={form.entity} onChange={set('entity')} className={inputClass}>
            <option value="">Choose one…</option>
            {options.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
          </select>
        </Field>

        <Field label="Event title" error={errors.title}>
          <input value={form.title} onChange={set('title')} className={inputClass}
            placeholder="e.g. Open Studio Night" />
        </Field>

        <Field label="Date and time" error={errors.date}>
          <input type="datetime-local" value={form.date} onChange={set('date')} className={inputClass} />
        </Field>

        <Field label="Location" error={errors.location} hint="Where people should go.">
          <input value={form.location} onChange={set('location')} className={inputClass}
            placeholder="e.g. GoDown Arts Centre, Nairobi" />
        </Field>

        {/* Picked from your own uploads rather than pasted — see
            components/media/MediaPicker.tsx. */}
        <MediaPicker
          label="Event poster"
          accept="image"
          value={form.imageUrl}
          onChange={(url) => setForm((f) => ({ ...f, imageUrl: url }))}
          hint="Optional."
        />

        <Field label="Details" error={errors.description}>
          <textarea value={form.description} onChange={set('description')} rows={4} maxLength={1200}
            className={`${inputClass} resize-none`}
            placeholder="What's happening, who should come, entry details…" />
        </Field>

        <Button type="submit" variant="accent" loading={saving}
          disabled={!form.entity || !form.title.trim() || !form.date} className="w-full">
          Publish event
        </Button>
      </form>
    </Modal>
  )
}
