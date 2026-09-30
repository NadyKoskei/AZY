// src/controllers/userController.js
// FR-04 / UC-03 (profiles) plus the follow feature that powers FR-10 and FR-14.

import mongoose from 'mongoose'
import User from '../models/User.js'
import Profile from '../models/Profile.js'
import Collective from '../models/Collective.js'
import Space from '../models/Space.js'
import Membership from '../models/Membership.js'
import { httpError } from '../middleware/errorHandler.js'

// GET /api/users/:id — auth
// One request returns everything the profile page needs, so the page doesn't
// have to fire five separate calls (NFR-04).
export async function getUser(req, res) {
  const user = await User.findById(req.params.id).select('name role createdAt following')
  if (!user) throw httpError(404, 'User not found.')

  // Run the independent lookups concurrently rather than awaiting one by one.
  const [profile, collectives, spaces, memberships, iFollow] = await Promise.all([
    Profile.findOne({ userId: user._id }),
    Collective.find({ ownerId: user._id }).select('name logoUrl category'),
    Space.find({ ownerId: user._id }).select('name imageUrl address'),
    Membership.find({ userId: user._id, status: 'approved' }).populate('collectiveId', 'name logoUrl'),
    // "following" is stored on the follower, so we ask: does MY user document
    // list this profile's id? That's what decides Follow vs Following button.
    User.exists({ _id: req.user.id, following: user._id }),
  ])

  res.json({
    user: {
      id: user._id,
      name: user.name,
      role: user.role,
      joinedAt: user.createdAt,
      isFollowedByMe: Boolean(iFollow),
      isMe: req.user.id === String(user._id),
    },
    profile,
    // Entities this user owns (SRS 2.2: a user *creates* collectives/spaces).
    ownedCollectives: collectives,
    ownedSpaces: spaces,
    // Collectives they belong to as an approved member (FR-07).
    memberOf: memberships.map((m) => m.collectiveId).filter(Boolean),
  })
}

// PUT /api/users/:id — owner only
// Updates the Profile document, and optionally the display name on User.
export async function updateUser(req, res) {
  // Ownership check: you may only edit yourself. Admins are allowed through so
  // they can clean up offensive profile text (FR-12).
  if (req.params.id !== req.user.id && req.user.role !== 'admin') {
    throw httpError(403, 'You can only edit your own profile.')
  }

  const { name, bio, location, discipline, profileImage, socialLinks } = req.body

  if (name) await User.findByIdAndUpdate(req.params.id, { name })

  // upsert:true creates the profile if it somehow doesn't exist yet.
  // Only fields actually sent are written, so a partial form submit can't wipe
  // the rest of the profile.
  const updates = { bio, location, discipline, profileImage, socialLinks }
  for (const key of Object.keys(updates)) {
    if (updates[key] === undefined) delete updates[key]
  }

  const profile = await Profile.findOneAndUpdate(
    { userId: req.params.id },
    { $set: updates },
    { new: true, upsert: true, runValidators: true }
  )

  res.json({ profile })
}

// POST /api/users/:id/follow — auth
// Toggles: call once to follow, again to unfollow. Feeds FR-14 and FR-10.
export async function toggleFollowUser(req, res) {
  const targetId = req.params.id
  if (targetId === req.user.id) throw httpError(400, 'You cannot follow yourself.')
  if (!(await User.exists({ _id: targetId }))) throw httpError(404, 'User not found.')

  const alreadyFollowing = await User.exists({ _id: req.user.id, following: targetId })

  // $addToSet / $pull are atomic — safer than reading the array, editing it in
  // JS and saving it back, which can lose a concurrent update.
  await User.findByIdAndUpdate(req.user.id,
    alreadyFollowing
      ? { $pull: { following: targetId } }
      : { $addToSet: { following: targetId } }
  )

  res.json({ following: !alreadyFollowing })
}

// GET /api/users/me/summary — auth
// Small counts for the dashboard cards, in one round-trip.
export async function mySummary(req, res) {
  const userId = new mongoose.Types.ObjectId(req.user.id)

  const [following, ownedCollectives, ownedSpaces, pendingRequests] = await Promise.all([
    User.findById(userId).select('following'),
    Collective.countDocuments({ ownerId: userId }),
    Space.countDocuments({ ownerId: userId }),
    // Requests waiting on THIS user because they admin the collective (FR-07).
    Membership.countDocuments({
      status: 'pending',
      collectiveId: { $in: await Collective.find({ ownerId: userId }).distinct('_id') },
    }),
  ])

  res.json({
    followingCount: following?.following?.length ?? 0,
    ownedCollectives,
    ownedSpaces,
    pendingRequests,
  })
}
