// src/models/User.js
// Collection: users. The authentication record — deliberately lean, because
// verifyToken() reads it on every single request (Architecture 4).
// Everything descriptive (bio, avatar, links) lives in Profile instead.

import mongoose from 'mongoose'
import bcrypt from 'bcryptjs'

// The five roles from SRS 2.2. "admin" is in the enum but is NOT offered at
// registration — admins are created with `npm run seed`.
export const ROLES = ['artist', 'collective', 'space', 'enthusiast', 'admin']

const userSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true, maxlength: 80 },

    email: {
      type: String,
      required: true,
      unique: true, // FR-01: unique email. Creates a unique index in MongoDB.
      lowercase: true, // so Alice@x.com and alice@x.com are the same account
      trim: true,
    },

    // NFR-01: only the bcrypt hash is ever stored, never the password.
    // `select: false` keeps it out of every query result unless explicitly
    // asked for with .select('+passwordHash') — so it can't leak in an API response.
    passwordHash: { type: String, required: true, select: false },

    role: { type: String, enum: ROLES, required: true },

    // FR-14 (personalised feed) and FR-10 (event notifications).
    // Users follow other users; Collectives and Spaces keep their own follower
    // arrays because those are entities, not accounts (see SRS 2.2).
    following: [{ type: mongoose.Schema.Types.ObjectId, ref: 'User' }],

    // FR-12: admin moderation. A suspended user can still log in but
    // verifyToken() blocks every request with 403.
    isSuspended: { type: Boolean, default: false },
  },
  { timestamps: true } // adds createdAt / updatedAt automatically
)

// Text index so FR-13 keyword search can match names.
userSchema.index({ name: 'text' })

// --- Helpers -------------------------------------------------------------

// Hash a plaintext password. 10 rounds is the usual balance between security
// and login speed; each extra round doubles the time to hash.
userSchema.statics.hashPassword = (plain) => bcrypt.hash(plain, 10)

// Compare a login attempt against the stored hash. bcrypt re-hashes the
// attempt with the salt baked into the stored hash, so the two are comparable.
userSchema.methods.comparePassword = function (plain) {
  return bcrypt.compare(plain, this.passwordHash)
}

export default mongoose.model('User', userSchema)
