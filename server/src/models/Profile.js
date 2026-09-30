// src/models/Profile.js
// Collection: profiles. FR-04. One-to-one with User (Architecture 4).
//
// Why split this out of User at all? Because verifyToken() hits the users
// collection on every request — keeping it small keeps auth fast, and profile
// data is only needed when someone actually views a profile page.

import mongoose from 'mongoose'

const profileSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      unique: true, // enforces the one-to-one relationship at the DB level
    },

    bio: { type: String, trim: true, maxlength: 600, default: '' },
    location: { type: String, trim: true, maxlength: 120, default: '' }, // e.g. "Kilimani, Nairobi"
    discipline: { type: String, trim: true, maxlength: 80, default: '' }, // e.g. "Painter", "Photographer"

    // IMAGE PLACEHOLDER: no file-upload service is in scope this version, so
    // this holds a URL the user pastes in (Imgur, Cloudinary, Drive...). The
    // frontend falls back to a coloured initial-letter tile when it's empty.
    profileImage: { type: String, trim: true, default: '' },

    // Free-form links. A sub-object keeps it simple to render and validate,
    // and NFR-05 is satisfied because adding a platform needs no migration.
    socialLinks: {
      instagram: { type: String, trim: true, default: '' },
      website: { type: String, trim: true, default: '' },
      x: { type: String, trim: true, default: '' },
    },
  },
  { timestamps: true }
)

// FR-13: lets search match on bio/location/discipline text.
profileSchema.index({ bio: 'text', location: 'text', discipline: 'text' })

export default mongoose.model('Profile', profileSchema)
