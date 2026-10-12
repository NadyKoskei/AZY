// src/models/Portfolio.js
// Collection: portfolios. FR-05 / UC-04 — an artist's body of work.
//
// One document per work, not an array inside the user: a document can grow
// without limit, be indexed and paginated, whereas a subdocument array is
// capped by MongoDB's 16MB document size (Architecture 4, one-to-many ref).

import mongoose from 'mongoose'

const portfolioSchema = new mongoose.Schema(
  {
    // Only Artist accounts can create these — enforced by checkRole('artist')
    // on the route, not by the schema.
    userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },

    title: { type: String, required: true, trim: true, maxlength: 120 },
    description: { type: String, trim: true, maxlength: 800, default: '' },

    // The Cloudinary URL of the work. Empty renders a placeholder tile.
    mediaUrl: { type: String, trim: true, default: '' },

    // Decides whether the frontend renders an <img> or a playable <video>.
    mediaType: { type: String, enum: ['image', 'video'], default: 'image' },

    // Cloudinary's identifier for the underlying file.
    publicId: { type: String, trim: true, default: '' },

    year: { type: Number, min: 1900, max: 2100 },
    medium: { type: String, trim: true, maxlength: 80, default: '' }, // "Oil on canvas"
  },
  { timestamps: true }
)

portfolioSchema.index({ title: 'text', description: 'text' })

export default mongoose.model('Portfolio', portfolioSchema)
