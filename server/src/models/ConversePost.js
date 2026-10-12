// src/models/ConversePost.js
// Collection: converseposts. FR-15 / UC-11 — the shared conversation feed.
// Every authenticated role posts here equally (SRS 2.2), including Enthusiasts.

import mongoose from 'mongoose'

// Replies are EMBEDDED, not a separate collection (Architecture 4). Reasoning:
// a reply is never read without its parent post, and there's no need to query
// replies on their own — so storing them inline means one database round-trip
// per post instead of two. The trade-off is the 16MB document cap, which is
// thousands of replies deep and fine for this scope.
const replySchema = new mongoose.Schema(
  {
    authorId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    content: { type: String, required: true, trim: true, maxlength: 500 },
  },
  { timestamps: true } // each reply gets its own createdAt
)

const conversePostSchema = new mongoose.Schema(
  {
    authorId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    content: { type: String, required: true, trim: true, maxlength: 800 },

    // Optional Cloudinary URL attached to a post. Named imageUrl for
    // historical reasons; mediaType below says what it actually is.
    imageUrl: { type: String, trim: true, default: '' },
    mediaType: { type: String, enum: ['image', 'video'], default: 'image' },

    // Storing WHO liked (not just a count) is what makes the heart render
    // filled for the current user, and prevents double-liking.
    likes: [{ type: mongoose.Schema.Types.ObjectId, ref: 'User' }],

    replies: [replySchema],

    // FR-12: flagged by a user, reviewed by an admin in /admin.
    isFlagged: { type: Boolean, default: false },
  },
  { timestamps: true }
)

// The feed is always "newest first", so index createdAt descending (NFR-04).
conversePostSchema.index({ createdAt: -1 })
conversePostSchema.index({ content: 'text' }) // FR-13 search

export default mongoose.model('ConversePost', conversePostSchema)
