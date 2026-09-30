// src/controllers/collectiveController.js
// FR-06 / UC-05 — collectives, and FR-10 following.
//
// SRS 2.2 / FR-06: ANY user can create a collective and becomes its admin. The
// role called "collective" simply means that's what the account signed up as —
// it is not a gate on creating one.

import Collective from '../models/Collective.js'
import Membership from '../models/Membership.js'
import { httpError } from '../middleware/errorHandler.js'

// POST /api/collectives — any authenticated user
export async function createCollective(req, res) {
  const collective = await Collective.create({
    ...req.body,
    ownerId: req.user.id, // the creator becomes the collective's admin
  })
  res.status(201).json({ collective })
}

// GET /api/collectives — auth. Browsable by everyone (shared directory).
export async function listCollectives(req, res) {
  const { q } = req.query

  // Case-insensitive partial match. A regex is used rather than $text search
  // because it matches half-typed words ("nai" finds "Nairobi"), which is what
  // a directory filter box needs.
  const filter = q ? { name: { $regex: q, $options: 'i' } } : {}

  const collectives = await Collective.find(filter)
    .populate('ownerId', 'name') // show who admins it
    .sort({ createdAt: -1 })
    .lean() // plain JS objects instead of Mongoose documents — faster for read-only

  // Attach the member count each card displays, in one grouped query rather
  // than one count query per collective (which would be N+1).
  const counts = await Membership.aggregate([
    { $match: { status: 'approved' } },
    { $group: { _id: '$collectiveId', n: { $sum: 1 } } },
  ])
  const countMap = Object.fromEntries(counts.map((c) => [String(c._id), c.n]))

  res.json({
    collectives: collectives.map((c) => ({
      ...c,
      memberCount: countMap[String(c._id)] || 0,
      followerCount: c.followers?.length || 0,
      isFollowedByMe: (c.followers || []).some((id) => String(id) === req.user.id),
      isMine: String(c.ownerId?._id) === req.user.id,
    })),
  })
}

// GET /api/collectives/:id — auth. Detail view with the member list.
export async function getCollective(req, res) {
  const collective = await Collective.findById(req.params.id).populate('ownerId', 'name role')
  if (!collective) throw httpError(404, 'Collective not found.')

  const isOwner = String(collective.ownerId._id) === req.user.id

  const [members, myMembership] = await Promise.all([
    Membership.find({ collectiveId: collective._id, status: 'approved' })
      .populate('userId', 'name role'),
    Membership.findOne({ collectiveId: collective._id, userId: req.user.id }),
  ])

  // Only the collective's admin may see who is waiting for approval (FR-07).
  const pending = isOwner
    ? await Membership.find({ collectiveId: collective._id, status: 'pending' })
        .populate('userId', 'name role')
    : []

  res.json({
    collective,
    isOwner,
    isFollowedByMe: collective.followers.some((id) => String(id) === req.user.id),
    members,
    pending,
    // Lets the UI show "Request sent" / "Member" instead of the join button.
    myMembershipStatus: myMembership?.status ?? null,
  })
}

// PUT /api/collectives/:id — collective admin (owner) only
export async function updateCollective(req, res) {
  const collective = await Collective.findById(req.params.id)
  if (!collective) throw httpError(404, 'Collective not found.')
  if (String(collective.ownerId) !== req.user.id && req.user.role !== 'admin') {
    throw httpError(403, 'Only the collective admin can edit this.')
  }

  for (const key of ['name', 'description', 'category', 'location', 'logoUrl']) {
    if (req.body[key] !== undefined) collective[key] = req.body[key]
  }

  await collective.save()
  res.json({ collective })
}

// DELETE /api/collectives/:id — owner or platform admin
export async function deleteCollective(req, res) {
  const collective = await Collective.findById(req.params.id)
  if (!collective) throw httpError(404, 'Collective not found.')
  if (String(collective.ownerId) !== req.user.id && req.user.role !== 'admin') {
    throw httpError(403, 'Only the collective admin can delete this.')
  }

  // Clean up the join rows too, or the memberships collection accumulates rows
  // pointing at a collective that no longer exists.
  await Promise.all([
    collective.deleteOne(),
    Membership.deleteMany({ collectiveId: collective._id }),
  ])

  res.json({ message: 'Collective deleted.' })
}

// POST /api/collectives/:id/follow — auth. Toggles following (FR-10).
export async function toggleFollowCollective(req, res) {
  const collective = await Collective.findById(req.params.id)
  if (!collective) throw httpError(404, 'Collective not found.')

  const following = collective.followers.some((id) => String(id) === req.user.id)

  await Collective.findByIdAndUpdate(collective._id,
    following
      ? { $pull: { followers: req.user.id } }
      : { $addToSet: { followers: req.user.id } }
  )

  res.json({ following: !following })
}
