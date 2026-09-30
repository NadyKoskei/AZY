// src/routes/membershipRoutes.js — mounted at /api/memberships. FR-07.

import { Router } from 'express'
import { body } from 'express-validator'
import validate from '../middleware/validate.js'
import checkRole from '../middleware/checkRole.js'
import { requestMembership, myMemberships } from '../controllers/membershipController.js'

const router = Router()

// UC-06 names the Artist as the actor who requests membership.
router.post(
  '/request',
  checkRole('artist'),
  [body('collectiveId').isMongoId().withMessage('Pick a collective.'), validate],
  requestMembership
)

// Any role can check the status of requests they've made.
router.get('/mine', myMemberships)

export default router
