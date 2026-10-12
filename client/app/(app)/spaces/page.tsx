// app/(app)/spaces/page.tsx  ->  /spaces
// FR-08 / UC-07 — the shared directory of creative spaces (studios, galleries,
// workshops, venues).
//
// WHO CAN DO WHAT HERE (SRS 2.2):
//   Browse ......... every role, identical view.
//   List a space ... Creative Space accounts only. spaceRoutes.js enforces this
//                    with checkRole('space'); useSession().canListSpace mirrors
//                    it so we don't render a button the API would reject.
//
// The map view of this same data lives at /spaces/map (FR-11).

'use client'

import Link from 'next/link'
import { useEffect, useState } from 'react'
import { Mail, MapPin, Phone, Plus, Trash2 } from 'lucide-react'
import { apiError, fieldErrors, spaces as spacesApi } from '@/lib/api'
import { useSession } from '@/lib/useSession'
import {
  Badge, Button, Card, EmptyState, ErrorNote, Field, ImageBox, Modal,
  PageHeader, Spinner, SuccessNote, inputClass,
} from '@/app/components/ui'
import MediaPicker from '@/app/components/media/MediaPicker'
import { SPACE_TYPES, type Space } from '@/types'

export default function SpacesPage() {
  const { canListSpace } = useSession()

  const [spaces, setSpaces] = useState<Space[]>([])
  const [query, setQuery] = useState('')
  const [type, setType] = useState('')
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [notice, setNotice] = useState<string | null>(null)
  const [modalOpen, setModalOpen] = useState(false)

  // Debounced so typing doesn't fire a request per keystroke.
  useEffect(() => {
    const timer = setTimeout(() => {
      setLoading(true)
      spacesApi.list({ q: query.trim() || undefined, type: type || undefined })
        .then((r) => setSpaces(r.spaces))
        .catch((err) => setError(apiError(err)))
        .finally(() => setLoading(false))
    }, 350)

    return () => clearTimeout(timer)
  }, [query, type])

  async function handleDelete(id: string) {
    if (!confirm('Remove this space listing?')) return
    try {
      await spacesApi.remove(id)
      setSpaces((prev) => prev.filter((s) => s._id !== id))
      setNotice('Space listing removed.')
    } catch (err) {
      setError(apiError(err))
    }
  }

  return (
    <>
      <PageHeader
        eyebrow="Spaces"
        title="Where work happens"
        subtitle="Studios, galleries and workshops open to Kenya's creative community."
        accent="green"
        action={
          canListSpace && (
            <Button onClick={() => setModalOpen(true)}>
              <Plus size={14} /> List a space
            </Button>
          )
        }
      />

      <ErrorNote message={error} />
      <SuccessNote message={notice} onDone={() => setNotice(null)} />

      {/* --- Filters -------------------------------------------------------- */}
      <div className="mb-5 flex flex-col gap-2 sm:flex-row">
        <input
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Search spaces by name…"
          className={inputClass}
        />
        <select value={type} onChange={(e) => setType(e.target.value)}
          className={`${inputClass} sm:w-48`}>
          <option value="">All types</option>
          {SPACE_TYPES.map((t) => <option key={t} value={t}>{t}</option>)}
        </select>
      </div>

      {/* A quiet pointer to the map, which is the same data pinned (FR-11). */}
      <Link href="/spaces/map"
        className="mb-5 inline-flex items-center gap-1.5 text-[12.5px] text-[var(--azy-green)]
          transition-opacity hover:opacity-75">
        <MapPin size={13} /> See these spaces on the map
      </Link>

      {loading ? (
        <Spinner label="Loading spaces" />
      ) : spaces.length === 0 ? (
        <EmptyState
          title={query || type ? 'No spaces match those filters' : 'No spaces listed yet'}
          hint={canListSpace
            ? 'List yours — it will appear here and as a pin on the shared map.'
            : 'Creative Space accounts add listings here (FR-08). Check back soon.'}
        />
      ) : (
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {spaces.map((s) => (
            <Card key={s._id} className="overflow-hidden">
              {/* The venue photo, from the owner's upload library. */}
              <ImageBox src={s.imageUrl} alt={s.name} tint="green"
                className="h-32 w-full" label="Space photo" />

              <div className="p-3.5">
                <div className="mb-2 flex flex-wrap items-center gap-1.5">
                  {s.spaceType && <Badge tone="green">{s.spaceType}</Badge>}
                  {s.isMine && <Badge tone="red">Yours</Badge>}
                </div>

                <p className="font-display text-[15px] font-semibold leading-snug text-[var(--text-primary)]">
                  {s.name}
                </p>

                {s.address && (
                  <p className="mt-1.5 flex items-start gap-1 text-[12px] text-[var(--text-muted)]">
                    <MapPin size={11} className="mt-0.5 shrink-0" /> {s.address}
                  </p>
                )}

                {s.description && (
                  <p className="mt-2 line-clamp-2 text-[12.5px] leading-relaxed text-[var(--text-secondary)]">
                    {s.description}
                  </p>
                )}

                {/* FR-08 requires contact details on the listing. The platform
                    facilitates contact only — no booking (SRS 6.2). */}
                <div className="mt-3 flex flex-col gap-1 text-[11.5px] text-[var(--text-secondary)]">
                  {s.contactInfo?.phone && (
                    <a href={`tel:${s.contactInfo.phone}`} className="flex items-center gap-1.5 hover:underline">
                      <Phone size={11} /> {s.contactInfo.phone}
                    </a>
                  )}
                  {s.contactInfo?.email && (
                    <a href={`mailto:${s.contactInfo.email}`} className="flex items-center gap-1.5 hover:underline">
                      <Mail size={11} /> {s.contactInfo.email}
                    </a>
                  )}
                </div>

                {s.isMine && (
                  <Button variant="danger" onClick={() => handleDelete(s._id)} className="mt-3">
                    <Trash2 size={12} /> Remove
                  </Button>
                )}
              </div>
            </Card>
          ))}
        </div>
      )}

      <SpaceModal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        onCreated={(s) => setSpaces((prev) => [{ ...s, isMine: true }, ...prev])}
      />
    </>
  )
}

// --- Create form: Creative Space accounts only (FR-08) --------------------
function SpaceModal({
  open, onClose, onCreated,
}: {
  open: boolean
  onClose: () => void
  onCreated: (s: Space) => void
}) {
  const empty = {
    name: '', spaceType: SPACE_TYPES[0] as string, address: '', description: '',
    lat: '', lng: '', phone: '', email: '', imageUrl: '',
  }
  const [form, setForm] = useState(empty)
  const [saving, setSaving] = useState(false)
  const [locating, setLocating] = useState(false)
  const [errors, setErrors] = useState<Record<string, string>>({})
  const [error, setError] = useState<string | null>(null)

  const set = (key: keyof typeof form) =>
    (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) =>
      setForm((f) => ({ ...f, [key]: e.target.value }))

  // Convenience for the common case: the owner is standing in the space.
  // The browser asks the user's permission before returning anything.
  function useMyLocation() {
    if (!navigator.geolocation) {
      setError('This browser cannot share a location. Type the coordinates instead.')
      return
    }
    setLocating(true)
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setForm((f) => ({
          ...f,
          lat: pos.coords.latitude.toFixed(6),
          lng: pos.coords.longitude.toFixed(6),
        }))
        setLocating(false)
      },
      () => {
        setError('Could not read your location. Type the coordinates instead.')
        setLocating(false)
      }
    )
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    setSaving(true)
    setError(null)
    setErrors({})
    try {
      // The API expects contactInfo as a nested object, and lat/lng as numbers.
      // It converts lat/lng into GeoJSON [lng, lat] server-side, so we never
      // deal with the reversed order here.
      const { space } = await spacesApi.create({
        name: form.name,
        spaceType: form.spaceType,
        address: form.address,
        description: form.description,
        lat: Number(form.lat),
        lng: Number(form.lng),
        contactInfo: { phone: form.phone, email: form.email },
        imageUrl: form.imageUrl,
      })
      onCreated(space)
      setForm(empty)
      onClose()
    } catch (err) {
      setErrors(fieldErrors(err))
      setError(apiError(err))
    } finally {
      setSaving(false)
    }
  }

  return (
    <Modal open={open} onClose={onClose} title="List a creative space">
      <form onSubmit={handleSubmit}>
        <ErrorNote message={error} />

        <Field label="Space name" error={errors.name}>
          <input value={form.name} onChange={set('name')} className={inputClass}
            placeholder="e.g. Dust Depo Studio" />
        </Field>

        <Field label="Type">
          <select value={form.spaceType} onChange={set('spaceType')} className={inputClass}>
            {SPACE_TYPES.map((t) => <option key={t} value={t}>{t}</option>)}
          </select>
        </Field>

        <Field label="Address" error={errors.address}>
          <input value={form.address} onChange={set('address')} className={inputClass}
            placeholder="Street, area, town" />
        </Field>

        {/* --- FR-11: the map needs a point to pin, so these are required ---- */}
        <div className="mb-1 flex items-end gap-2">
          <div className="flex-1">
            <Field label="Latitude" error={errors.lat}>
              <input value={form.lat} onChange={set('lat')} className={inputClass}
                placeholder="-1.2921" inputMode="decimal" />
            </Field>
          </div>
          <div className="flex-1">
            <Field label="Longitude" error={errors.lng}>
              <input value={form.lng} onChange={set('lng')} className={inputClass}
                placeholder="36.8219" inputMode="decimal" />
            </Field>
          </div>
        </div>

        <Button type="button" variant="ghost" onClick={useMyLocation} loading={locating}
          className="mb-4 w-full">
          <MapPin size={13} /> Use my current location
        </Button>

        <p className="mb-4 rounded-lg bg-[var(--surface-cream)] px-3 py-2 text-[11.5px]
          leading-relaxed text-[var(--text-secondary)]">
          {/* HOW TO GET COORDINATES BY HAND — worth keeping, because "Use my
              current location" only helps if you are physically at the space. */}
          Don&apos;t know the coordinates? Open Google Maps, right-click the spot,
          and click the numbers at the top of the menu to copy them. The first is
          latitude, the second longitude.
        </p>

        <Field label="Phone" error={errors['contactInfo.phone']} hint="Optional.">
          <input value={form.phone} onChange={set('phone')} className={inputClass}
            placeholder="+254…" />
        </Field>

        <Field label="Email" error={errors['contactInfo.email']} hint="Optional.">
          <input value={form.email} onChange={set('email')} className={inputClass}
            placeholder="hello@space.co.ke" type="email" />
        </Field>

        {/* Picked from your own uploads rather than pasted — see
            components/media/MediaPicker.tsx. */}
        <MediaPicker
          label="Photo of the space"
          accept="image"
          value={form.imageUrl}
          onChange={(url) => setForm((f) => ({ ...f, imageUrl: url }))}
          hint="Optional. Shown on the card and in the map popup."
        />

        <Field label="About the space" error={errors.description}>
          <textarea value={form.description} onChange={set('description')} rows={3} maxLength={800}
            className={`${inputClass} resize-none`}
            placeholder="Facilities, who it suits, opening hours…" />
        </Field>

        <Button type="submit" variant="accent" loading={saving}
          disabled={!form.name.trim() || !form.lat || !form.lng} className="w-full">
          Publish listing
        </Button>
      </form>
    </Modal>
  )
}
