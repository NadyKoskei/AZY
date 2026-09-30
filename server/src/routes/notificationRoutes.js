// src/routes/notificationRoutes.js — mounted at /api/notifications. FR-10.

import { Router } from 'express'
import { param } from 'express-validator'
import validate from '../middleware/validate.js'
import { listNotifications, markRead, markAllRead } from '../controllers/notificationController.js'

const router = Router()

// No role gate and no :userId parameter anywhere — the controller always reads
// req.user.id, so it is impossible to request someone else's notifications.
router.get('/', listNotifications)
router.patch('/read-all', markAllRead) // before '/:id/read' to avoid the id match
router.patch('/:id/read', param('id').isMongoId(), validate, markRead)

export default router
