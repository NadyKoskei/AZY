// app/(app)/collectives/[id]/page.tsx  ->  /collectives/:id
// FR-06, FR-07 / UC-05, UC-06 — collective detail, membership requests, and the
// admin's approve/reject queue.
//
// THREE DIFFERENT VIEWERS SEE THREE DIFFERENT ACTION SETS:
//   The collective's admin (isOwner) .. sees the pending-requests queue and can
//                                       approve/reject, plus delete the group.
//   An Artist who isn't a member ...... sees "Ask to join" (FR-07). Only artists,
//                                       because membershipRoutes.js gates the
//                                       request endpoint with checkRole('artist').
//   Everyone else ..................... reads the page and can follow it (FR-10).
//
// Nobody is blocked from *seeing* this page — that is the SRS 2.2 rule.

'use client'

import Link from 'next/link'
import { useParams, useRouter } from 'next/navigation'
import { useCallback, useEffect, useState } from 'react'
import {
  ArrowLeft, Check, MapPin, Trash2, UserPlus, Users, X,
} from 'lucide-react'
import { apiError, collectives as collectivesApi, memberships as membershipsApi } from '@/lib/api'
import { useSession } from '@/lib/useSession'
import {
  Avatar, Badge, Button, Card, EmptyState, ErrorNote, ImageBox,
  RoleBadge, Spinner, SuccessNote, timeAgo,
} from '@/app/components/ui'
import type { Collective, Membership, UserRole } from '@/types'

// The detail endpoint returns the collective plus per-viewer flags.
interface CollectiveDetail {
  collective: Collective
  isOwner: boolean
  isFollowedByMe: boolean
  members: Membership[]
  pending: Membership[]
  myMembershipStatus: 'pending' | 'approved' | 'rejected' | null
}

// Membership.userId is populated with { _id, name, role } on this endpoint.
function memberUser(m: Membership): { _id: string; name: string; role?: UserRole } {
  return typeof m.userId === 'object' && m.userId
    ? m.userId
    : { _id: String(m.userId), name: 'Unknown' }
}

export default function CollectiveDetailPage() {
  const router = useRouter()
  const { id } = useParams<{ id: string }>()
  const { canJoinCollective } = useSession()

  const [data, setData] = useState<CollectiveDetail | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [notice, setNotice] = useState<string | null>(null)
  const [busy, setBusy] = useState(false) // guards the action buttons

  // useCallback so the effect below doesn't re-run on every render.
  const load = useCallback(() => {
    return collectivesApi.get(id)
      .then(setData)
      .catch((err) => setError(apiError(err)))
      .finally(() => setLoading(false))
  }, [id])

  useEffect(() => { load() }, [load])

  // --- FR-07: an artist asks to join -------------------------------------
  async function handleJoin() {
    setBusy(true)
    setError(null)
    try {
      await membershipsApi.request(id)
      setNotice('Request sent — the collective admin will review it.')
      await load() // re-fetch so myMembershipStatus flips to "pending"
    } catch (err) {
      setError(apiError(err))
    } finally {
      setBusy(false)
    }
  }

  // --- FR-10: follow to get this collective's event notifications ---------
  async function handleFollow() {
    if (!data) return
    setBusy(true)
    try {
      const { following } = await collectivesApi.toggleFollow(id)
      // Update just this flag rather than re-fetching the whole page.
      setData({ ...data, isFollowedByMe: following })
      setNotice(following
        ? 'Following — you will be notified about their events.'
        : 'Unfollowed.')
    } catch (err) {
      setError(apiError(err))
    } finally {
      setBusy(false)
    }
  }

  // --- FR-07: the admin approves or rejects a request ---------------------
  async function handleDecide(membershipId: string, action: 'approve' | 'reject') {
    setBusy(true)
    setError(null)
    try {
      await collectivesApi.decide(id, membershipId, action)
      setNotice(action === 'approve' ? 'Member approved.' : 'Request declined.')
      await load() // the member moves from "pending" to "members"
    } catch (err) {
      setError(apiError(err))
    } finally {
      setBusy(false)
    }
  }

  async function handleDelete() {
    if (!confirm('Delete this collective? Its membership records go too. This cannot be undone.')) return
    try {
      await collectivesApi.remove(id)
      router.push('/collectives')
    } catch (err) {
      setError(apiError(err))
    }
  }

  if (loading) return <Spinner label="Loading collective" />
  if (!data) return <><ErrorNote message={error} /><EmptyState title="Collective not found" /></>

  const { collective, isOwner, isFollowedByMe, members, pending, myMembershipStatus } = data

  return (
    <>
      <Link href="/collectives"
        className="mb-5 inline-flex items-center gap-1.5 text-[12px] text-[var(--text-secondary)]
          transition-colors hover:text-[var(--text-primary)]">
        <ArrowLeft size={13} /> All collectives
      </Link>

      <ErrorNote message={error} />
      <SuccessNote message={notice} onDone={() => setNotice(null)} />

      {/* --- Header card ---------------------------------------------------- */}
      <Card className="mb-5 overflow-hidden">
        {/* The collective's logo, from the admin's upload library. */}
        <ImageBox src={collective.logoUrl} alt={collective.name} tint="green"
          className="h-36 w-full md:h-44" label="Collective logo" />

        <div className="p-4 md:p-5">
          <div className="mb-2 flex flex-wrap items-center gap-1.5">
            {collective.category && <Badge tone="gold">{collective.category}</Badge>}
            {isOwner && <Badge tone="red">You admin this</Badge>}
            {myMembershipStatus === 'approved' && <Badge tone="green">You are a member</Badge>}
            {myMembershipStatus === 'pending' && <Badge tone="neutral">Request pending</Badge>}
          </div>

          <h1 className="font-display text-2xl font-semibold text-[var(--text-primary)] md:text-3xl">
            {collective.name}
          </h1>

          <div className="mt-2 flex flex-wrap items-center gap-3 text-[12px] text-[var(--text-muted)]">
            <span className="flex items-center gap-1">
              <Users size={12} /> {members.length} member{members.length === 1 ? '' : 's'}
            </span>
            {collective.location && (
              <span className="flex items-center gap-1"><MapPin size={12} /> {collective.location}</span>
            )}
          </div>

          {collective.description && (
            <p className="mt-3.5 whitespace-pre-wrap text-[14px] leading-relaxed text-[var(--text-secondary)]">
              {collective.description}
            </p>
          )}

          {/* --- Actions, chosen by who is looking ---------------------------- */}
          <div className="mt-5 flex flex-wrap gap-2">
            <Button variant={isFollowedByMe ? 'ghost' : 'primary'} loading={busy} onClick={handleFollow}>
              {isFollowedByMe ? 'Following' : 'Follow'}
            </Button>

            {/* FR-07 — the join button appears only for artists who are not
                already the admin, a member, or waiting on a decision. */}
            {canJoinCollective && !isOwner && myMembershipStatus === null && (
              <Button variant="accent" loading={busy} onClick={handleJoin}>
                <UserPlus size={14} /> Ask to join
              </Button>
            )}

            {/* A previously rejected artist may try again — the backend reopens
                the same membership row rather than creating a duplicate. */}
            {canJoinCollective && !isOwner && myMembershipStatus === 'rejected' && (
              <Button variant="ghost" loading={busy} onClick={handleJoin}>
                Request again
              </Button>
            )}

            {isOwner && (
              <Button variant="danger" onClick={handleDelete}>
                <Trash2 size={13} /> Delete collective
              </Button>
            )}
          </div>

          {/* Explains the absent join button rather than leaving a silent gap. */}
          {!canJoinCollective && !isOwner && myMembershipStatus === null && (
            <p className="mt-3 text-[11.5px] leading-relaxed text-[var(--text-muted)]">
              Membership is for Artist accounts (FR-07). You can still follow this
              collective to hear about their events.
            </p>
          )}
        </div>
      </Card>

      {/* --- Pending requests: ADMIN ONLY (FR-07) --------------------------- */}
      {/* The API only sends `pending` when you own the collective, so this block
          simply never has data for anyone else. */}
      {isOwner && (
        <section className="mb-6">
          <h2 className="font-display mb-2.5 text-lg font-semibold text-[var(--text-primary)]">
            Join requests
            {pending.length > 0 && (
              <span className="ml-2 align-middle"><Badge tone="red">{pending.length}</Badge></span>
            )}
          </h2>

          {pending.length === 0 ? (
            <p className="rounded-xl border border-dashed border-[var(--border-subtle)]
              bg-[var(--surface-cream)] px-4 py-6 text-center text-[13px] text-[var(--text-secondary)]">
              No one is waiting for a decision.
            </p>
          ) : (
            <div className="flex flex-col gap-2">
              {pending.map((m) => {
                const u = memberUser(m)
                return (
                  <Card key={m._id} className="flex flex-wrap items-center gap-3 p-3">
                    <Avatar name={u.name} size={34} />

                    <div className="min-w-0 flex-1">
                      <Link href={`/profile/${u._id}`}
                        className="text-[13.5px] font-medium text-[var(--text-primary)] hover:underline">
                        {u.name}
                      </Link>
                      <div className="mt-0.5 flex items-center gap-2">
                        <RoleBadge role={u.role} />
                        <span className="text-[11px] text-[var(--text-muted)]">
                          asked {timeAgo(m.requestedAt)}
                        </span>
                      </div>
                    </div>

                    <div className="flex gap-1.5">
                      <Button variant="accent" loading={busy}
                        onClick={() => handleDecide(m._id, 'approve')}>
                        <Check size={13} /> Approve
                      </Button>
                      <Button variant="ghost" loading={busy}
                        onClick={() => handleDecide(m._id, 'reject')}>
                        <X size={13} /> Decline
                      </Button>
                    </div>
                  </Card>
                )
              })}
            </div>
          )}
        </section>
      )}

      {/* --- Member list: visible to every role ----------------------------- */}
      <section>
        <h2 className="font-display mb-2.5 text-lg font-semibold text-[var(--text-primary)]">
          Members
        </h2>

        {members.length === 0 ? (
          <EmptyState title="No members yet"
            hint="Approved artists appear here. Anyone can follow the collective without joining it." />
        ) : (
          <div className="grid gap-2 sm:grid-cols-2">
            {members.map((m) => {
              const u = memberUser(m)
              return (
                <Card key={m._id} as="link" href={`/profile/${u._id}`}
                  className="flex items-center gap-3 p-3">
                  <Avatar name={u.name} size={34} />
                  <div className="min-w-0">
                    <p className="truncate text-[13.5px] font-medium text-[var(--text-primary)]">
                      {u.name}
                    </p>
                    <RoleBadge role={u.role} />
                  </div>
                </Card>
              )
            })}
          </div>
        )}
      </section>
    </>
  )
}
