// src/models/Canverse.js
// Collection: canverses. FR-16 / UC-12 — the shared scrollable artwork gallery.
//
// Browsable by every role; only Artist accounts can post to it (SRS 2.2),
// enforced with checkRole('artist') on the POST route.

import mongoose from 'mongoose'

const canverseSchema = new mongoose.Schema(
  {
    artistId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },

    // IMAGE PLACEHOLDER: the artwork image URL. Required here because a
    // Canverse *is* the image — a caption alone would be a Converse post.
    imageUrl: { type: String, required: true, trim: true },

    caption: { type: String, trim: true, maxlength: 400, default: '' },

    likes: [{ type: mongoose.Schema.Types.ObjectId, ref: 'User' }],

    isFlagged: { type: Boolean, default: false }, // FR-12 moderation
  },
  { timestamps: true }
)

canverseSchema.index({ createdAt: -1 })
canverseSchema.index({ caption: 'text' })

export default mongoose.model('Canverse', canverseSchema)
