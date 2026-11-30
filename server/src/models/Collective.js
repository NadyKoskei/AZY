// src/models/Collective.js
// Collection: collectives. FR-06 / UC-05.
//
// Key idea from SRS 2.2: a Collective is NOT an account. It is an entity a user
// creates; that user becomes its admin (ownerId) and still logs into the same
// shared dashboard as everyone else. That is why there is no password here.

import mongoose from 'mongoose'

const collectiveSchema = new mongoose.Schema(
  {
    // The user who created it and therefore admins it — approves membership
    // requests (FR-07) and posts events for this collective (FR-09).
    ownerId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },

    name: { type: String, required: true, trim: true, maxlength: 100, unique: true },
    description: { type: String, trim: true, maxlength: 800, default: '' },
    category: { type: String, trim: true, maxlength: 60, default: 'General' }, // "Muralists", "Photography"...
    location: { type: String, trim: true, maxlength: 120, default: '' },

    // Cloudinary URL of the logo; the frontend falls back to an initial
    // tile when it is empty.
    logoUrl: { type: String, trim: true, default: '' },

    // FR-10: who gets notified when this collective posts an event.
    // Stored here rather than in a separate Follows collection because the
    // list is small and always read together with the collective itself.
    followers: [{ type: mongoose.Schema.Types.ObjectId, ref: 'User' }],
  },
  { timestamps: true }
)

collectiveSchema.index({ name: 'text', description: 'text', category: 'text' })

export default mongoose.model('Collective', collectiveSchema)
