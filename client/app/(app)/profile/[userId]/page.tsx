// app/(app)/profile/[userId]/page.tsx  ->  /profile/:userId
// FR-04, FR-05 / UC-03, UC-04 — one profile page that serves as both "my
// profile" and "someone else's profile".
//
// WHY ONE PAGE INSTEAD OF TWO:
// The API tells us which case we're in — GET /api/users/:id returns
// `user.isMe`. So the same page shows an "Edit profile" button to the owner and
// a "Follow" button to everyone else, instead of duplicating the layout.
//
// THE THREE TABS:
//   Overview   — bio, affiliations, a peek at the portfolio. Everyone sees it.
//   Portfolio  — the full body of work (FR-05).
//   Upload     — the Cloudinary media library. YOUR OWN PROFILE ONLY. This is
//                where photos and videos are uploaded, and where you choose to
//                post them (see components/media/MediaStudio.tsx).

'use client'

import Link from 'next/link'
import { useParams, useSearchParams } from 'next/navigation'
import { useCallback, useEffect, useState } from 'react'
import { motion } from 'motion/react'
import {
  AtSign, Building2, ExternalLink, Globe, MapPin, Pencil, Plus, Trash2,
  Upload, Users,
} from 'lucide-react'
import {
  apiError, fieldErrors, portfolios as portfoliosApi, users as usersApi,
} from '@/lib/api'
import { useSession } from '@/lib/useSession'
import {
  Avatar, Badge, Button, Card, EASE_OUT, EmptyState, ErrorNote, Field,
  MediaFrame, Modal, PlayOverlay, RoleBadge, Spinner, SuccessNote, Tabs,
  inputClass,
} from '@/app/components/ui'
import MediaStudio from '@/app/components/media/MediaStudio'
import MediaPicker from '@/app/components/media/MediaPicker'
import type { Collective, MediaKind, PortfolioItem, Profile, Space, UserRole } from '@/types'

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

type TabValue = 'overview' | 'portfolio' | 'upload'

export default function ProfilePage() {
  const { userId } = useParams<{ userId: string }>()
  const { user: me } = useSession()

  // Lets other parts of the app deep-link to a tab, e.g. the account menu's
  // "Upload media" item linking to /profile/<id>?tab=upload.
  const searchParams = useSearchParams()
  const requestedTab = searchParams.get('tab')

  const [data, setData] = useState<UserDetail | null>(null)
  const [items, setItems] = useState<PortfolioItem[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [notice, setNotice] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)
  const [tab, setTab] = useState<TabValue>(
    requestedTab === 'upload' || requestedTab === 'portfolio' ? requestedTab : 'overview'
  )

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

  // Viewing a different person resets the tab: "Upload" is not a tab that
  // exists on someone else's profile, and leaving it selected would show an
  // empty panel. A ?tab= on the URL still wins, so deep links keep working.
  useEffect(() => {
    setTab(
      requestedTab === 'upload' || requestedTab === 'portfolio' ? requestedTab : 'overview'
    )
  }, [userId, requestedTab])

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

  const tabs: { value: TabValue; label: string; count?: number }[] = [
    { value: 'overview', label: 'Overview' },
    { value: 'portfolio', label: 'Portfolio', count: items.length },
    // The media library is private, so it is only ever offered to its owner.
    ...(user.isMe ? [{ value: 'upload' as const, label: 'Upload media' }] : []),
  ]

  return (
    <>
      <ErrorNote message={error} />
      <SuccessNote message={notice} onDone={() => setNotice(null)} />

      {/* --- Identity banner ------------------------------------------------
          The cream band behind the avatar gives the page a masthead instead of
          starting straight into content, and the grain keeps it from looking
          like a flat grey box. */}
      <Card className="mb-6 overflow-hidden">
        <div className="azy-grain relative h-24 bg-paper-warm md:h-28">
          {/* A single soft brush of brand colour, drawn rather than imported,
              so the banner has some movement in it. */}
          <svg className="absolute inset-0 h-full w-full" preserveAspectRatio="none"
            viewBox="0 0 400 100" aria-hidden>
            <path d="M0 72 C 70 44, 140 86, 210 58 S 340 34, 400 56 L400 100 L0 100 Z"
              fill="var(--color-azy-red)" opacity=".07" />
            <path d="M0 84 C 90 62, 150 96, 240 72 S 350 56, 400 74 L400 100 L0 100 Z"
              fill="var(--color-azy-green)" opacity=".06" />
          </svg>
        </div>

        <div className="px-4 pb-5 md:px-6">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-end">
            {/* Pulled up over the banner so it overlaps, the way a masthead
                portrait does. */}
            <div className="-mt-10 md:-mt-12">
              <Avatar name={user.name} src={profile?.profileImage} size={84} ring />
            </div>

            <div className="min-w-0 flex-1 pb-1">
              <div className="mb-1.5 flex flex-wrap items-center gap-1.5">
                <RoleBadge role={user.role} />
                {profile?.discipline && <Badge tone="neutral">{profile.discipline}</Badge>}
              </div>

              <h1 className="font-display text-[26px] font-semibold leading-tight tracking-tight text-ink">
                {user.name}
              </h1>

              <div className="mt-1.5 flex flex-wrap items-center gap-3 text-[12px] text-ink-faint">
                {profile?.location && (
                  <span className="flex items-center gap-1"><MapPin size={11} /> {profile.location}</span>
                )}
                <span>
                  Joined {new Date(user.joinedAt).toLocaleDateString('en-KE', {
                    month: 'long', year: 'numeric',
                  })}
                </span>
              </div>
            </div>

            {/* --- Owner vs. visitor actions -------------------------------- */}
            <div className="flex shrink-0 flex-wrap gap-2 pb-1">
              {user.isMe ? (
                <>
                  <Button variant="ghost" onClick={() => setEditOpen(true)}>
                    <Pencil size={13} /> Edit profile
                  </Button>
                  <Button variant="primary" onClick={() => setTab('upload')}>
                    <Upload size={13} /> Upload
                  </Button>
                </>
              ) : (
                <Button variant={user.isFollowedByMe ? 'ghost' : 'primary'}
                  loading={busy} onClick={handleFollow}>
                  {user.isFollowedByMe ? 'Following' : 'Follow'}
                </Button>
              )}
            </div>
          </div>

          {profile?.bio && (
            <p className="mt-4 max-w-2xl whitespace-pre-wrap text-[13.5px] leading-relaxed text-ink-muted">
              {profile.bio}
            </p>
          )}

          {/* --- Social links (FR-04) ---------------------------------------
              rel="noreferrer" on external links stops the destination page
              seeing where the click came from, and blocks window.opener
              tampering. */}
          <div className="mt-3 flex flex-wrap gap-3 text-[12px]">
            {profile?.socialLinks?.instagram && (
              <a href={profile.socialLinks.instagram} target="_blank" rel="noreferrer"
                className="flex items-center gap-1.5 text-azy-red hover:underline">
                <AtSign size={12} /> Instagram
              </a>
            )}
            {profile?.socialLinks?.x && (
              <a href={profile.socialLinks.x} target="_blank" rel="noreferrer"
                className="flex items-center gap-1.5 text-azy-red hover:underline">
                <ExternalLink size={12} /> X
              </a>
            )}
            {profile?.socialLinks?.website && (
              <a href={profile.socialLinks.website} target="_blank" rel="noreferrer"
                className="flex items-center gap-1.5 text-azy-red hover:underline">
                <Globe size={12} /> Website
              </a>
            )}
          </div>
        </div>
      </Card>

      <div className="mb-6">
        <Tabs tabs={tabs} value={tab} onChange={setTab} />
      </div>

      {/* The key makes React remount on every tab change, so the panel fades
          in rather than swapping its contents in place. */}
      <motion.div
        key={tab}
        initial={{ opacity: 0, y: 8 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.3, ease: EASE_OUT }}
      >
        {tab === 'overview' && (
          <>
            {/* --- Collectives and spaces this user is connected to --------- */}
            {(ownedCollectives.length > 0 || ownedSpaces.length > 0 || memberOf.length > 0) && (
              <section className="mb-7">
                <h2 className="font-display mb-3 text-base font-semibold text-ink">Affiliations</h2>

                <div className="flex flex-wrap gap-2">
                  {/* Collectives they created — SRS 2.2: a user *creates* a
                      collective and becomes its admin. */}
                  {ownedCollectives.map((c) => (
                    <AffiliationChip key={c._id} href={`/collectives/${c._id}`}
                      icon={<Users size={11} className="text-azy-red" />}
                      name={c.name} note="admin" />
                  ))}

                  {/* Collectives they belong to as an approved member (FR-07). */}
                  {memberOf.map((c) => (
                    <AffiliationChip key={c._id} href={`/collectives/${c._id}`}
                      icon={<Users size={11} className="text-azy-green" />}
                      name={c.name} note="member" />
                  ))}

                  {ownedSpaces.map((s) => (
                    <AffiliationChip key={s._id} href="/spaces"
                      icon={<Building2 size={11} className="text-azy-green" />}
                      name={s.name} />
                  ))}
                </div>
              </section>
            )}

            {/* A taste of the portfolio; the full set lives in its own tab. */}
            <section>
              <div className="mb-3 flex items-center justify-between">
                <h2 className="font-display text-base font-semibold text-ink">Recent work</h2>
                {items.length > 3 && (
                  <button onClick={() => setTab('portfolio')}
                    className="text-[12px] text-azy-red hover:underline">
                    See all {items.length}
                  </button>
                )}
              </div>

              {items.length === 0 ? (
                <EmptyState
                  title="No work uploaded yet"
                  hint={canAddWork
                    ? 'Upload a photo or video, then add it to your portfolio.'
                    : user.role === 'artist'
                      ? 'This artist has not uploaded work yet.'
                      : 'Portfolios belong to Artist accounts (FR-05).'}
                  action={canAddWork && <Button onClick={() => setTab('upload')}>Upload media</Button>}
                />
              ) : (
                <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                  {items.slice(0, 3).map((item) => (
                    <WorkCard key={item._id} item={item} />
                  ))}
                </div>
              )}
            </section>
          </>
        )}

        {tab === 'portfolio' && (
          <section>
            <div className="mb-4 flex items-center justify-between">
              <h2 className="font-display text-base font-semibold text-ink">
                Portfolio
                <span className="ml-2 text-[12px] font-normal text-ink-faint">{items.length}</span>
              </h2>
              <div className="flex gap-2">
                {items.length > 0 && (
                  <Link href={`/portfolio/${userId}`}
                    className="self-center text-[12px] text-azy-red hover:underline">
                    Full view
                  </Link>
                )}
                {canAddWork && (
                  <Button variant="accent" size="sm" onClick={() => setWorkOpen(true)}>
                    <Plus size={13} /> Add work
                  </Button>
                )}
              </div>
            </div>

            {items.length === 0 ? (
              <EmptyState
                title="Portfolio is empty"
                hint={canAddWork
                  ? 'Upload a photo or video first, then publish it here.'
                  : 'Nothing has been added yet.'}
                action={canAddWork && <Button onClick={() => setTab('upload')}>Upload media</Button>}
              />
            ) : (
              <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                {items.map((item) => (
                  <WorkCard key={item._id} item={item}
                    onDelete={user.isMe ? () => handleDeleteWork(item._id) : undefined} />
                ))}
              </div>
            )}
          </section>
        )}

        {/* The upload library. Guarded on isMe as well as on the tab list, so
            it cannot be reached by someone else's profile at all. */}
        {tab === 'upload' && user.isMe && <MediaStudio />}
      </motion.div>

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

// --- Small pieces --------------------------------------------------------

function AffiliationChip({
  href, icon, name, note,
}: {
  href: string; icon: React.ReactNode; name: string; note?: string
}) {
  return (
    <Link href={href}
      className="flex items-center gap-1.5 rounded-full border border-line bg-paper px-3 py-1.5
        text-[12px] text-ink-muted transition-colors hover:border-line-strong hover:text-ink">
      {icon} {name}
      {note && <span className="text-[10px] text-ink-faint">{note}</span>}
    </Link>
  )
}

// One portfolio entry. Renders a playable video when the work IS a video —
// the whole reason the media library exists.
function WorkCard({ item, onDelete }: { item: PortfolioItem; onDelete?: () => void }) {
  const isVideo = item.mediaType === 'video'

  return (
    <Card interactive={!onDelete} className="group overflow-hidden">
      <div className="relative aspect-[4/3] overflow-hidden bg-paper-deep">
        <MediaFrame
          src={item.mediaUrl}
          kind={isVideo ? 'video' : 'image'}
          alt={item.title}
          tint="red"
          label="No media"
          className="h-full w-full transition-transform duration-500 group-hover:scale-[1.04]"
        />
        {/* Only overlay the play badge when the video has no controls of its
            own showing — MediaFrame gives videos native controls, so this is
            purely a hint on the still frame. */}
        {isVideo && <PlayOverlay />}
      </div>

      <div className="p-4">
        <p className="text-[14px] font-medium leading-snug text-ink">{item.title}</p>

        {(item.medium || item.year) && (
          <p className="mt-1 text-[11px] text-ink-faint">
            {[item.medium, item.year].filter(Boolean).join(' · ')}
          </p>
        )}

        {item.description && (
          <p className="mt-2 line-clamp-2 text-[12.5px] leading-relaxed text-ink-muted">
            {item.description}
          </p>
        )}

        {onDelete && (
          <Button variant="danger" size="sm" onClick={onDelete} className="mt-3">
            <Trash2 size={12} /> Remove
          </Button>
        )}
      </div>
    </Card>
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

        {/* Picked from the user's own uploads rather than pasted — see
            components/media/MediaPicker.tsx. Photos only: an animated avatar
            would be distracting at 36px in the nav bar. */}
        <MediaPicker
          label="Profile picture"
          accept="image"
          value={form.profileImage}
          onChange={(url) => setForm((f) => ({ ...f, profileImage: url }))}
          hint="Optional. Leave empty to use your initial instead."
        />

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
  const empty = {
    title: '', medium: '', year: '', mediaUrl: '', description: '',
    mediaType: 'image' as MediaKind,
  }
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
        mediaType: form.mediaType,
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

        <MediaPicker
          label="The work"
          value={form.mediaUrl}
          onChange={(url, kind) => setForm((f) => ({ ...f, mediaUrl: url, mediaType: kind }))}
          hint="Pick from your uploads, or upload a new photo or video."
        />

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
