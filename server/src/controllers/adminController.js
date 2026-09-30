// src/controllers/adminController.js
// FR-12 / UC-10 — the moderation panel. Every route in this file sits behind
// checkRole('admin').

import User from '../models/User.js'
import Profile from '../models/Profile.js'
import Portfolio from '../models/Portfolio.js'
import Collective from '../models/Collective.js'
import Membership from '../models/Membership.js'
import Space from '../models/Space.js'
import Event from '../models/Event.js'
import ConversePost from '../models/ConversePost.js'
import Canverse from '../models/Canverse.js'
import MarketplaceListing from '../models/MarketplaceListing.js'
import Notification from '../models/Notification.js'
import { httpError } from '../middleware/errorHandler.js'

// GET /api/admin/stats — the numbers across the top of the admin page.
export async function stats(req, res) {
  const [users, collectives, spaces, events, posts, artworks, listings] = await Promise.all([
    User.countDocuments(),
    Collective.countDocuments(),
    Space.countDocuments(),
    Event.countDocuments(),
    ConversePost.countDocuments(),
    Canverse.countDocuments(),
    MarketplaceListing.countDocuments(),
  ])

  // Grouped in one query instead of one countDocuments per role.
  const byRole = await User.aggregate([{ $group: { _id: '$role', n: { $sum: 1 } } }])

  res.json({
    totals: { users, collectives, spaces, events, posts, artworks, listings },
    usersByRole: Object.fromEntries(byRole.map((r) => [r._id, r.n])),
  })
}

// GET /api/admin/users?q= — list/search all accounts.
export async function listUsers(req, res) {
  const filter = req.query.q
    ? { $or: [
        { name: { $regex: req.query.q, $options: 'i' } },
        { email: { $regex: req.query.q, $options: 'i' } },
      ] }
    : {}

  const users = await User.find(filter).select('name email role isSuspended createdAt')
    .sort({ createdAt: -1 })
    .limit(200)

  res.json({ users })
}

// PATCH /api/admin/users/:id/suspend — reversible alternative to deleting.
// Prefer this over deletion: it stops the account immediately but keeps their
// content and history intact.
export async function toggleSuspend(req, res) {
  if (req.params.id === req.user.id) throw httpError(400, 'You cannot suspend yourself.')

  const user = await User.findById(req.params.id)
  if (!user) throw httpError(404, 'User not found.')

  user.isSuspended = !user.isSuspended
  await user.save()

  res.json({ user: { id: user._id, isSuspended: user.isSuspended } })
}

// DELETE /api/admin/users/:id
// Removes the account AND everything it authored. MongoDB has no foreign keys
// or cascading deletes, so this cleanup is entirely our responsibility —
// skipping it would leave "orphan" documents whose author no longer exists and
// which crash any page that tries to populate them.
export async function deleteUser(req, res) {
  if (req.params.id === req.user.id) throw httpError(400, 'You cannot delete your own account here.')

  const user = await User.findById(req.params.id)
  if (!user) throw httpError(404, 'User not found.')

  const id = user._id

  // Collectives and spaces they own are removed first so their memberships and
  // events can be cleaned up by id.
  const ownedCollectives = await Collective.find({ ownerId: id }).distinct('_id')

  await Promise.all([
    Profile.deleteOne({ userId: id }),
    Portfolio.deleteMany({ userId: id }),
    Collective.deleteMany({ ownerId: id }),
    Membership.deleteMany({ $or: [{ userId: id }, { collectiveId: { $in: ownedCollectives } }] }),
    Space.deleteMany({ ownerId: id }),
    Event.deleteMany({ creatorId: id }),
    ConversePost.deleteMany({ authorId: id }),
    Canverse.deleteMany({ artistId: id }),
    MarketplaceListing.deleteMany({ artistId: id }),
    Notification.deleteMany({ userId: id }),
    // Also remove them from other people's "following" lists.
    User.updateMany({ following: id }, { $pull: { following: id } }),
    user.deleteOne(),
  ])

  res.json({ message: 'User and all their content deleted.' })
}

// GET /api/admin/flagged — the moderation queue: everything users reported.
export async function listFlagged(req, res) {
  const [posts, artworks, listings] = await Promise.all([
    ConversePost.find({ isFlagged: true }).populate('authorId', 'name email').lean(),
    Canverse.find({ isFlagged: true }).populate('artistId', 'name email').lean(),
    MarketplaceListing.find({ isFlagged: true }).populate('artistId', 'name email').lean(),
  ])

  // Normalised into one list so the admin UI can render a single table
  // regardless of which collection the item came from.
  res.json({
    flagged: [
      ...posts.map((p) => ({ kind: 'converse', id: p._id, text: p.content, author: p.authorId })),
      ...artworks.map((a) => ({ kind: 'canverse', id: a._id, text: a.caption, image: a.imageUrl, author: a.artistId })),
      ...listings.map((l) => ({ kind: 'listing', id: l._id, text: l.title, author: l.artistId })),
    ],
  })
}

// POST /api/admin/moderate — resolve one flagged item.
// Body: { kind: "converse"|"canverse"|"listing", id, action: "remove"|"dismiss" }
export async function moderate(req, res) {
  const { kind, id, action } = req.body

  const models = { converse: ConversePost, canverse: Canverse, listing: MarketplaceListing }
  const Model = models[kind]
  if (!Model) throw httpError(400, 'Unknown content type.')

  if (action === 'remove') {
    await Model.findByIdAndDelete(id)
    return res.json({ message: 'Content removed.' })
  }

  // "dismiss" = the report was unfounded; clear the flag and leave the content.
  await Model.findByIdAndUpdate(id, { isFlagged: false })
  res.json({ message: 'Report dismissed.' })
}
