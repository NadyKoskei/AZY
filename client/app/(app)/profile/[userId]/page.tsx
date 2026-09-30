// app/(app)/profile/[userId]/page.tsx  ->  /profile/:userId
// FR-04, FR-05 / UC-03, UC-04 — one profile page that serves as both "my
// profile" and "someone else's profile".
//
// WHY ONE PAGE INSTEAD OF TWO:
// The API tells us which case we're in — GET /api/users/:id returns
// `user.isMe`. So the same page shows an "Edit profile" button to the owner and
// a "Follow" button to everyone else, instead of duplicating the layout.
//
// PORTFOLIO (FR-05): shown for every user who has items. Adding items is
// Artist-only (portfolioRoutes.js -> checkRole('artist')), and only on your own
// profile — an artist cannot add work to someone else's portfolio.

'use client'

import Link from 'next/link'
import { useParams } from 'next/navigation'
import { useCallback, useEffect, useState } from 'react'
// NOTE: this version of lucide-react ships no brand icons (Instagram, X, …) —
// they were removed for trademark reasons. AtSign / ExternalLink / Globe stand
// in for them, which is why the social links below use generic glyphs.
import {
  AtSign, Building2, ExternalLink, Globe, MapPin, Pencil, Plus, Trash2, Users,
} from 'lucide-react'
import {
  apiError, fieldErrors, portfolios as portfoliosApi, users as usersApi,
} from '@/lib/api'
import { useSession } from '@/lib/useSession'
import {
  Avatar, Badge, Button, Card, EmptyState, ErrorNote, Field, ImageBox, Modal,
  RoleBadge, Spinner, SuccessNote, inputClass,
} from '@/app/components/ui'
import type { Collective, PortfolioItem, Profile, Space, UserRole } from '@/types'

interface UserDetail {
  user: {
    id: string; name: string; role: UserRole; joinedAt: string
    isFollowedByMe: boolean; isMe: boolean
  }
  profile: Profile | null
  ownedCollectives: Collective[]
  ownedSpaces: Space[]
  memberOf: Collective[]
}

export default function ProfilePage() {
  const { userId } = useParams<{ userId: string }>()
  const { user: me } = useSession()

  const [data, setData] = useState<UserDetail | null>(null)
  const [items, setItems] = useState<PortfolioItem[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [notice, setNotice] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)

  const [editOpen, setEditOpen] = useState(false)
  const [workOpen, setWorkOpen] = useState(false)

  const load = useCallback(() => {
    setLoading(true)
    // Both calls are independent, so fire them together rather than in sequence.
    return Promise.all([
      usersApi.get(userId),
      portfoliosApi.list(userId).catch(() => ({ items: [] })), // absent portfolio is fine
    ])
      .then(([detail, portfolio]) => {
        setData(detail)
        setItems(portfolio.items)
      })
      .catch((err) => setError(apiError(err)))
      .finally(() => setLoading(false))
  }, [userId])

  // load() sets state as its first act, and React forbids that synchronously
  // inside an effect body — so it is called through an inner async function.
  useEffect(() => {
    const run = async () => { await load() }
    run()
  }, [load])

  async function handleFollow() {
    if (!data) return
    setBusy(true)
    try {
      const { following } = await usersApi.toggleFollow(userId)
      setData({ ...data, user: { ...data.user, isFollowedByMe: following } })
    } catch (err) {
      setError(apiError(err))
    } finally {
      setBusy(false)
    }
  }

  async function handleDeleteWork(id: string) {
    if (!confirm('Remove this work from your portfolio?')) return
    try {
      await portfoliosApi.remove(id)
      setItems((prev) => prev.filter((i) => i._id !== id))
    } catch (err) {
      setError(apiError(err))
    }
  }

  if (loading) return <Spinner label="Loading profile" />
  if (!data) return <><ErrorNote message={error} /><EmptyState title="Profile not found" /></>

  const { user, profile, ownedCollectives, ownedSpaces, memberOf } = data

  // Adding portfolio work: your own profile + you are an artist (FR-05).
  const canAddWork = user.isMe && me?.role === 'artist'

  return (
    <>
      <ErrorNote message={error} />
      <SuccessNote message={notice} onDone={() => setNotice(null)} />

      {/* --- Identity card -------------------------------------------------- */}
      <Card className="mb-5 p-4 md:p-5">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-start">
          {/* IMAGE PLACEHOLDER: profileImage is a URL the user pasted; Avatar
              falls back to their initial on a tinted disc. */}
          <Avatar name={user.name} src={profile?.profileImage} size={72} />

          <div className="min-w-0 flex-1">
            <div className="mb-1.5 flex flex-wrap items-center gap-1.5">
              <RoleBadge role={user.role} />
              {profile?.discipline && <Badge tone="neutral">{profile.discipline}</Badge>}
            </div>

            <h1 className="font-display text-2xl font-semibold text-[var(--text-primary)]">
              {user.name}
            </h1>

            <div className="mt-1.5 flex flex-wrap items-center gap-3 text-[12px] text-[var(--text-muted)]">
              {profile?.location && (
                <span className="flex items-center gap-1"><MapPin size={11} /> {profile.location}</span>
              )}
              <span>
                Joined {new Date(user.joinedAt).toLocaleDateString('en-KE', {
                  month: 'long', year: 'numeric',
                })}
              </span>
            </div>

            {profile?.bio && (
              <p className="mt-3 whitespace-pre-wrap text-[13.5px] leading-relaxed text-[var(--text-secondary)]">
                {profile.bio}
              </p>
            )}

            {/* --- Social links (FR-04) -------------------------------------- */}
            {/* rel="noreferrer" on external links stops the destination page
                seeing where the click came from, and blocks window.opener
                tampering. */}
            <div className="mt-3 flex flex-wrap gap-3 text-[12px]">
              {profile?.socialLinks?.instagram && (
                <a href={profile.socialLinks.instagram} target="_blank" rel="noreferrer"
                  className="flex items-center gap-1.5 text-[var(--azy-red)] hover:underline">
                  <AtSign size={12} /> Instagram
                </a>
              )}
              {profile?.socialLinks?.x && (
                <a href={profile.socialLinks.x} target="_blank" rel="noreferrer"
                  className="flex items-center gap-1.5 text-[var(--azy-red)] hover:underline">
                  <ExternalLink size={12} /> X
                </a>
              )}
              {profile?.socialLinks?.website && (
                <a href={profile.socialLinks.website} target="_blank" rel="noreferrer"
                  className="flex items-center gap-1.5 text-[var(--azy-red)] hover:underline">
                  <Globe size={12} /> Website
                </a>
              )}
            </div>

            {/* --- Owner vs. visitor actions -------------------------------- */}
            <div className="mt-4 flex flex-wrap gap-2">
              {user.isMe ? (
                <Button variant="ghost" onClick={() => setEditOpen(true)}>
                  <Pencil size={13} /> Edit profile
                </Button>
              ) : (
                <Button variant={user.isFollowedByMe ? 'ghost' : 'primary'}
                  loading={busy} onClick={handleFollow}>
                  {user.isFollowedByMe ? 'Following' : 'Follow'}
                </Button>
              )}

              {canAddWork && (
                <Button variant="accent" onClick={() => setWorkOpen(true)}>
                  <Plus size={13} /> Add work
                </Button>
              )}
            </div>
          </div>
        </div>
      </Card>

      {/* --- Collectives and spaces this user is connected to --------------- */}
      {(ownedCollectives.length > 0 || ownedSpaces.length > 0 || memberOf.length > 0) && (
        <section className="mb-6">
          <h2 className="font-display mb-2.5 text-base font-semibold text-[var(--text-primary)]">
            Affiliations
          </h2>

          <div className="flex flex-wrap gap-2">
            {/* Collectives they created — SRS 2.2: a user *creates* a collective
                and becomes its admin. */}
            {ownedCollectives.map((c) => (
              <Link key={c._id} href={`/collectives/${c._id}`}
                className="flex items-center gap-1.5 rounded-full border border-[var(--border-subtle)]
                  px-3 py-1.5 text-[12px] text-[var(--text-secondary)] transition-colors
                  hover:border-[var(--text-muted)]">
                <Users size={11} className="text-[var(--azy-red)]" /> {c.name}
                <span className="text-[10px] text-[var(--text-muted)]">admin</span>
              </Link>
            ))}

            {/* Collectives they belong to as an approved member (FR-07). */}
            {memberOf.map((c) => (
              <Link key={c._id} href={`/collectives/${c._id}`}
                className="flex items-center gap-1.5 rounded-full border border-[var(--border-subtle)]
                  px-3 py-1.5 text-[12px] text-[var(--text-secondary)] transition-colors
                  hover:border-[var(--text-muted)]">
                <Users size={11} className="text-[var(--azy-green)]" /> {c.name}
                <span className="text-[10px] text-[var(--text-muted)]">member</span>
              </Link>
            ))}

            {ownedSpaces.map((s) => (
              <Link key={s._id} href="/spaces"
                className="flex items-center gap-1.5 rounded-full border border-[var(--border-subtle)]
                  px-3 py-1.5 text-[12px] text-[var(--text-secondary)] transition-colors
                  hover:border-[var(--text-muted)]">
                <Building2 size={11} className="text-[var(--azy-green)]" /> {s.name}
              </Link>
            ))}
          </div>
        </section>
      )}

      {/* --- Portfolio (FR-05) --------------------------------------------- */}
      <section>
        <div className="mb-2.5 flex items-center justify-between">
          <h2 className="font-display text-base font-semibold text-[var(--text-primary)]">
            Portfolio
          </h2>
          {items.length > 0 && (
            <Link href={`/portfolio/${userId}`}
              className="text-[12px] text-[var(--azy-red)] hover:underline">
              View full portfolio
            </Link>
          )}
        </div>

        {items.length === 0 ? (
          <EmptyState
            title="No work uploaded yet"
            hint={canAddWork
              ? 'Add your first piece — it shows on your profile to every role on the platform.'
              : user.role === 'artist'
                ? 'This artist has not uploaded work yet.'
                : 'Portfolios belong to Artist accounts (FR-05).'}
            action={canAddWork && <Button onClick={() => setWorkOpen(true)}>Add work</Button>}
          />
        ) : (
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {/* Only the first six here; /portfolio/:userId shows everything. */}
            {items.slice(0, 6).map((item) => (
              <Card key={item._id} className="overflow-hidden">
                <ImageBox src={item.mediaUrl} alt={item.title} tint="red"
                  className="h-36 w-full" label="Artwork" />

                <div className="p-3">
                  <p className="text-[13.5px] font-medium leading-snug text-[var(--text-primary)]">
                    {item.title}
                  </p>

                  <p className="mt-1 text-[11px] text-[var(--text-muted)]">
                    {[item.medium, item.year].filter(Boolean).join(' · ')}
                  </p>

                  {item.description && (
                    <p className="mt-1.5 line-clamp-2 text-[12px] leading-relaxed text-[var(--text-secondary)]">
                      {item.description}
                    </p>
                  )}

                  {user.isMe && (
                    <Button variant="danger" onClick={() => handleDeleteWork(item._id)} className="mt-2.5">
                      <Trash2 size={12} /> Remove
                    </Button>
                  )}
                </div>
              </Card>
            ))}
          </div>
        )}
      </section>

      {/* --- Modals -------------------------------------------------------- */}
      {/* WHY THE `key`: it changes every time the modal opens or closes, which
          makes React throw the old EditProfileModal away and mount a fresh one.
          Its useState initialisers then re-read the current profile, so a
          cancelled edit never leaves stale text in the inputs next time.
          Remounting like this replaces the "copy props into state in an effect"
          pattern, which React advises against. */}
      <EditProfileModal
        key={editOpen ? 'edit-open' : 'edit-closed'}
        open={editOpen}
        onClose={() => setEditOpen(false)}
        userId={userId}
        currentName={user.name}
        profile={profile}
        onSaved={() => {
          setNotice('Profile updated.')
          load() // re-fetch so the header reflects the new values
        }}
      />

      <AddWorkModal
        open={workOpen}
        onClose={() => setWorkOpen(false)}
        onCreated={(item) => {
          setItems((prev) => [item, ...prev])
          setNotice('Work added to your portfolio.')
        }}
      />
    </>
  )
}

// --- Edit profile: owner only (FR-04) ------------------------------------
// The API also enforces this — updateUser rejects any id that isn't your own
// (admins excepted, so they can clean up offensive text).
function EditProfileModal({
  open, onClose, userId, currentName, profile, onSaved,
}: {
  open: boolean
  onClose: () => void
  userId: string
  currentName: string
  profile: Profile | null
  onSaved: () => void
}) {
  const [form, setForm] = useState({
    name: currentName,
    bio: profile?.bio ?? '',
    location: profile?.location ?? '',
    discipline: profile?.discipline ?? '',
    profileImage: profile?.profileImage ?? '',
    instagram: profile?.socialLinks?.instagram ?? '',
    x: profile?.socialLinks?.x ?? '',
    website: profile?.socialLinks?.website ?? '',
  })
  const [saving, setSaving] = useState(false)
  const [errors, setErrors] = useState<Record<string, string>>({})
  const [error, setError] = useState<string | null>(null)

  // NOTE: there is deliberately no effect here re-seeding `form` from props.
  // The parent gives this component a `key` that changes whenever the modal
  // opens, so React remounts it and the useState initialisers above run again
  // with fresh values. That achieves the same thing without an extra render.

  const set = (key: keyof typeof form) =>
    (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) =>
      setForm((f) => ({ ...f, [key]: e.target.value }))

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    setSaving(true)
    setError(null)
    setErrors({})
    try {
      await usersApi.update(userId, {
        name: form.name,
        bio: form.bio,
        location: form.location,
        discipline: form.discipline,
        profileImage: form.profileImage,
        // socialLinks is a nested object on the Profile document.
        socialLinks: { instagram: form.instagram, x: form.x, website: form.website },
      })
      onSaved()
      onClose()
    } catch (err) {
      setErrors(fieldErrors(err))
      setError(apiError(err))
    } finally {
      setSaving(false)
    }
  }

  return (
    <Modal open={open} onClose={onClose} title="Edit profile">
      <form onSubmit={handleSubmit}>
        <ErrorNote message={error} />

        <Field label="Display name" error={errors.name}>
          <input value={form.name} onChange={set('name')} className={inputClass} />
        </Field>

        <Field label="Discipline" error={errors.discipline}
          hint="What you do — e.g. Painter, Sculptor, Curator.">
          <input value={form.discipline} onChange={set('discipline')} className={inputClass} />
        </Field>

        <Field label="Location" error={errors.location}>
          <input value={form.location} onChange={set('location')} className={inputClass}
            placeholder="Nairobi" />
        </Field>

        {/* IMAGE PLACEHOLDER: profile picture URL. Clearing the box removes it —
            the API skips URL validation on an empty string for exactly that. */}
        <Field label="Profile picture link" error={errors.profileImage}
          hint="Optional. Leave empty to use your initial instead.">
          <input value={form.profileImage} onChange={set('profileImage')}
            className={`${inputClass} text-[12px]`} placeholder="https://…" />
        </Field>

        <Field label="Bio" error={errors.bio}>
          <textarea value={form.bio} onChange={set('bio')} rows={4} maxLength={600}
            className={`${inputClass} resize-none`}
            placeholder="A few lines about your practice…" />
        </Field>

        <Field label="Instagram">
          <input value={form.instagram} onChange={set('instagram')}
            className={`${inputClass} text-[12px]`} placeholder="https://instagram.com/…" />
        </Field>

        <Field label="X">
          <input value={form.x} onChange={set('x')}
            className={`${inputClass} text-[12px]`} placeholder="https://x.com/…" />
        </Field>

        <Field label="Website">
          <input value={form.website} onChange={set('website')}
            className={`${inputClass} text-[12px]`} placeholder="https://…" />
        </Field>

        <Button type="submit" variant="accent" loading={saving}
          disabled={!form.name.trim()} className="w-full">
          Save changes
        </Button>
      </form>
    </Modal>
  )
}

// --- Add portfolio work: Artists, own profile only (FR-05) ---------------
function AddWorkModal({
  open, onClose, onCreated,
}: {
  open: boolean
  onClose: () => void
  onCreated: (item: PortfolioItem) => void
}) {
  const empty = { title: '', medium: '', year: '', mediaUrl: '', description: '' }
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
      const { item } = await portfoliosApi.create({
        title: form.title,
        medium: form.medium,
        // The validator wants an integer or nothing at all — an empty string
        // would fail isInt, so send undefined instead.
        year: form.year ? Number(form.year) : undefined,
        mediaUrl: form.mediaUrl,
        description: form.description,
      })
      onCreated(item)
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
    <Modal open={open} onClose={onClose} title="Add work to portfolio">
      <form onSubmit={handleSubmit}>
        <ErrorNote message={error} />

        <Field label="Title" error={errors.title}>
          <input value={form.title} onChange={set('title')} className={inputClass}
            placeholder="e.g. Harvest, II" />
        </Field>

        <Field label="Medium" error={errors.medium} hint="Optional — e.g. Oil on canvas.">
          <input value={form.medium} onChange={set('medium')} className={inputClass} />
        </Field>

        <Field label="Year" error={errors.year} hint="Optional.">
          <input value={form.year} onChange={set('year')} className={inputClass}
            placeholder="2025" inputMode="numeric" />
        </Field>

        {/* IMAGE PLACEHOLDER: the artwork image URL. */}
        <Field label="Image link" error={errors.mediaUrl} hint="Optional. Must start with https://">
          <input value={form.mediaUrl} onChange={set('mediaUrl')}
            className={`${inputClass} text-[12px]`} placeholder="https://…" />
        </Field>

        <Field label="About this work" error={errors.description}>
          <textarea value={form.description} onChange={set('description')} rows={3} maxLength={800}
            className={`${inputClass} resize-none`} />
        </Field>

        <Button type="submit" variant="accent" loading={saving}
          disabled={!form.title.trim()} className="w-full">
          Add to portfolio
        </Button>
      </form>
    </Modal>
  )
}
