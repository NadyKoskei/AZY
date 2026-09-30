// src/routes/adminRoutes.js — mounted at /api/admin. FR-12 / UC-10.

import { Router } from 'express'
import { body, param } from 'express-validator'
import validate from '../middleware/validate.js'
import checkRole from '../middleware/checkRole.js'
import {
  stats, listUsers, toggleSuspend, deleteUser, listFlagged, moderate,
} from '../controllers/adminController.js'

const router = Router()

// One gate for the whole router — every route below is admin-only. Applying it
// here rather than per-route means a newly added route can't be forgotten.
router.use(checkRole('admin'))

router.get('/stats', stats)
router.get('/users', listUsers)
router.patch('/users/:id/suspend', param('id').isMongoId(), validate, toggleSuspend)
router.delete('/users/:id', param('id').isMongoId(), validate, deleteUser)

router.get('/flagged', listFlagged)
router.post(
  '/moderate',
  [
    body('kind').isIn(['converse', 'canverse', 'listing']),
    body('id').isMongoId(),
    body('action').isIn(['remove', 'dismiss']),
    validate,
  ],
  moderate
)

export default router
