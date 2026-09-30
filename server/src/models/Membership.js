// src/models/Membership.js
// Collection: memberships. FR-07 / UC-06 — the Artist <-> Collective link.
//
// This is a "join collection" for a many-to-many relationship. It exists as its
// own collection rather than as an array on either side because the link itself
// carries data: a status and two timestamps (Architecture 4, key relationships).

import mongoose from 'mongoose'

const membershipSchema = new mongoose.Schema({
  userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
  collectiveId: { type: mongoose.Schema.Types.ObjectId, ref: 'Collective', required: true, index: true },

  // pending  -> artist has asked to join
  // approved -> collective admin accepted; the artist is now a member
  // rejected -> declined; kept (not deleted) so the artist sees the outcome
  status: { type: String, enum: ['pending', 'approved', 'rejected'], default: 'pending' },

  requestedAt: { type: Date, default: Date.now },
  approvedAt: { type: Date },
})

// Compound unique index: one membership row per (user, collective) pair, so a
// user physically cannot spam the same collective with duplicate requests.
// This is enforced by MongoDB, not by application code — the safest place.
membershipSchema.index({ userId: 1, collectiveId: 1 }, { unique: true })

export default mongoose.model('Membership', membershipSchema)
