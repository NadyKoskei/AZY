// src/controllers/membershipController.js
// FR-07 / UC-06 — artist requests to join a collective; the collective's admin
// approves or rejects.

import Collective from '../models/Collective.js'
import Membership from '../models/Membership.js'
import { httpError } from '../middleware/errorHandler.js'
import { notifyOne } from '../utils/notify.js'

// POST /api/memberships/request — Artist only
export async function requestMembership(req, res) {
  const { collectiveId } = req.body

  const collective = await Collective.findById(collectiveId)
  if (!collective) throw httpError(404, 'Collective not found.')
  if (String(collective.ownerId) === req.user.id) {
    throw httpError(400, 'You already admin this collective.')
  }

  // The compound unique index on (userId, collectiveId) would also stop this,
  // but checking here lets us give a clearer message than "duplicate key".
  const existing = await Membership.findOne({ userId: req.user.id, collectiveId })
  if (existing) {
    if (existing.status === 'pending') throw httpError(409, 'Your request is already pending.')
    if (existing.status === 'approved') throw httpError(409, 'You are already a member.')
    // Previously rejected — let them try again by reopening the same row
    // instead of creating a second one (the unique index forbids that anyway).
    existing.status = 'pending'
    existing.requestedAt = new Date()
    await existing.save()
    return res.status(201).json({ membership: existing })
  }

  const membership = await Membership.create({ userId: req.user.id, collectiveId })

  // Tell the collective's admin there's something to review.
  await notifyOne(collective.ownerId, {
    message: `${req.user.name} asked to join ${collective.name}.`,
    type: 'membership',
    link: `/collectives/${collective._id}`,
  })

  res.status(201).json({ membership })
}

// POST /api/collectives/:id/members — collective admin only
// Body: { membershipId, action: "approve" | "reject" }
export async function decideMembership(req, res) {
  const { membershipId, action } = req.body

  const collective = await Collective.findById(req.params.id)
  if (!collective) throw httpError(404, 'Collective not found.')

  // The gate that makes this "Collective Admin"-only: you must own THIS
  // collective. A role check alone isn't enough — any collective-role user
  // would otherwise be able to approve members for someone else's group.
  if (String(collective.ownerId) !== req.user.id && req.user.role !== 'admin') {
    throw httpError(403, 'Only this collective\'s admin can manage members.')
  }

  const membership = await Membership.findOne({ _id: membershipId, collectiveId: collective._id })
    .populate('userId', 'name')
  if (!membership) throw httpError(404, 'Request not found.')

  membership.status = action === 'approve' ? 'approved' : 'rejected'
  membership.approvedAt = action === 'approve' ? new Date() : undefined
  await membership.save()

  // Let the artist know the outcome either way.
  await notifyOne(membership.userId._id, {
    message: action === 'approve'
      ? `You are now a member of ${collective.name}.`
      : `Your request to join ${collective.name} was declined.`,
    type: 'membership',
    link: `/collectives/${collective._id}`,
  })

  res.json({ membership })
}

// GET /api/memberships/mine — auth
// The "My collectives" section of the dashboard: every request this user has
// made and where it stands.
export async function myMemberships(req, res) {
  const memberships = await Membership.find({ userId: req.user.id })
    .populate('collectiveId', 'name logoUrl category')
    .sort({ requestedAt: -1 })

  res.json({ memberships })
}
