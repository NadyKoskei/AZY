// src/models/Canverse.js
// Collection: canverses. FR-16 / UC-12 — the shared scrollable artwork gallery.
//
// Browsable by every role; only Artist accounts can post to it (SRS 2.2),
// enforced with checkRole('artist') on the POST route.

import mongoose from 'mongoose'

const canverseSchema = new mongoose.Schema(
  {
    artistId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },

    // The Cloudinary URL of the artwork. Required, because a Canverse *is*
    // the media — a caption on its own would just be a Converse post.
    // Named imageUrl for historical reasons; it holds a video URL too.
    imageUrl: { type: String, required: true, trim: true },

    // Tells the frontend whether to render an <img> or a <video>. Videos are
    // uploaded through the profile media library (see models/Media.js).
    mediaType: { type: String, enum: ['image', 'video'], default: 'image' },

    // Cloudinary's identifier for the underlying file, kept so the asset can
    // be traced back to the uploader's library.
    publicId: { type: String, trim: true, default: '' },

    caption: { type: String, trim: true, maxlength: 400, default: '' },

    likes: [{ type: mongoose.Schema.Types.ObjectId, ref: 'User' }],

    isFlagged: { type: Boolean, default: false }, // FR-12 moderation
  },
  { timestamps: true }
)

canverseSchema.index({ createdAt: -1 })
canverseSchema.index({ caption: 'text' })

export default mongoose.model('Canverse', canverseSchema)
