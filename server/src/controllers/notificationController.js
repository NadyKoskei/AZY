// src/controllers/notificationController.js
// FR-10 — reading in-platform alerts. Notifications are *written* by
// utils/notify.js from whichever controller caused them.

import Notification from '../models/Notification.js'
import { httpError } from '../middleware/errorHandler.js'

// GET /api/notifications — auth. Only ever your own.
export async function listNotifications(req, res) {
  const notifications = await Notification.find({ userId: req.user.id })
    .sort({ createdAt: -1 })
    .limit(50)
    .lean()

  // The nav bell shows this number.
  const unreadCount = await Notification.countDocuments({ userId: req.user.id, isRead: false })

  res.json({ notifications, unreadCount })
}

// PATCH /api/notifications/:id/read — auth
export async function markRead(req, res) {
  // Filtering on userId as well as _id means you cannot mark someone else's
  // notification as read by guessing its id.
  const notification = await Notification.findOneAndUpdate(
    { _id: req.params.id, userId: req.user.id },
    { isRead: true },
    { new: true }
  )
  if (!notification) throw httpError(404, 'Notification not found.')
  res.json({ notification })
}

// PATCH /api/notifications/read-all — auth
export async function markAllRead(req, res) {
  await Notification.updateMany({ userId: req.user.id, isRead: false }, { isRead: true })
  res.json({ message: 'All caught up.' })
}
