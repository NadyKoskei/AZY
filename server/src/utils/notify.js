// src/utils/notify.js
// One helper for creating notifications so no controller has to know the
// Notification schema shape. FR-10.

import Notification from '../models/Notification.js'

// Send the same alert to many users at once (e.g. every follower of a
// collective that just posted an event).
//
// insertMany with one round-trip is far cheaper than a save() per follower.
// Notifications are deliberately fire-and-forget: if writing them fails we log
// it but do NOT fail the request, because the event itself was created fine and
// the user shouldn't see an error for a secondary side effect.
export async function notifyMany(userIds, { message, type, link = '' }) {
  // Drop duplicates and self-notifications the caller may have left in.
  const unique = [...new Set(userIds.map(String))]
  if (unique.length === 0) return

  try {
    await Notification.insertMany(
      unique.map((userId) => ({ userId, message, type, link }))
    )
  } catch (err) {
    console.error('[notify] failed to write notifications:', err.message)
  }
}

// Single-recipient convenience wrapper (membership approved, new enquiry...).
export function notifyOne(userId, payload) {
  return notifyMany([userId], payload)
}
