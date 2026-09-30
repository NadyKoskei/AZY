// src/models/DiscoverContent.js
// Collection: discovercontents. FR-20 / UC-15 — the curated educational section.
//
// Readable by every authenticated role, writable by Admin only (SRS 2.2). This
// is the one section where content is editorial rather than user-generated.

import mongoose from 'mongoose'

const discoverSchema = new mongoose.Schema(
  {
    title: { type: String, required: true, trim: true, maxlength: 160 },

    category: {
      type: String,
      default: 'Art Movements',
      enum: ['Art Movements', 'Techniques', 'Kenyan Art History', 'Careers', 'Materials'],
      index: true,
    },

    body: { type: String, required: true, trim: true, maxlength: 8000 },

    // IMAGE PLACEHOLDER: pasted hero image URL for the article card.
    imageUrl: { type: String, trim: true, default: '' },

    // Which admin wrote it — shown as a byline and useful for accountability.
    createdBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  },
  { timestamps: true }
)

discoverSchema.index({ title: 'text', body: 'text' })

export default mongoose.model('DiscoverContent', discoverSchema)
