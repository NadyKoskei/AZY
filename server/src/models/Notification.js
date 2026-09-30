// src/models/Notification.js
// Collection: notifications. FR-10 — in-platform alerts only (no email/SMS,
// which is out of scope per SRS 6.2).

import mongoose from 'mongoose'

const notificationSchema = new mongoose.Schema(
  {
    // Who should see this alert.
    userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },

    message: { type: String, required: true, maxlength: 300 },

    // Lets the UI pick an icon and know where to send the click.
    type: {
      type: String,
      enum: ['event', 'membership', 'enquiry', 'reply', 'system'],
      default: 'system',
    },

    // Deep link, e.g. "/events" or "/marketplace/652f...". Kept as a plain
      // string so notifications never break if a page path changes.
    link: { type: String, default: '' },

    isRead: { type: Boolean, default: false },
  },
  { timestamps: true }
)

// The notifications page always asks "newest unread first for this user", so a
// compound index on exactly that shape keeps it fast (NFR-04).
notificationSchema.index({ userId: 1, createdAt: -1 })

export default mongoose.model('Notification', notificationSchema)
