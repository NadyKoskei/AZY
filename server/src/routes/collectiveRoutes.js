// src/routes/collectiveRoutes.js — mounted at /api/collectives. FR-06, FR-07.

import { Router } from 'express'
import { body, param } from 'express-validator'
import validate from '../middleware/validate.js'
import {
  createCollective, listCollectives, getCollective,
  updateCollective, deleteCollective, toggleFollowCollective,
} from '../controllers/collectiveController.js'
import { decideMembership } from '../controllers/membershipController.js'

const router = Router()

router.get('/', listCollectives)
router.get('/:id', param('id').isMongoId(), validate, getCollective)

// FR-06 says "Any user can create a Collective and becomes its admin", so there
// is deliberately NO checkRole here. Ownership (not role) is what gates editing.
router.post(
  '/',
  [
    body('name').trim().notEmpty().withMessage('Name the collective.').isLength({ max: 100 }).escape(),
    body('description').optional().trim().isLength({ max: 800 }).escape(),
    body('category').optional().trim().isLength({ max: 60 }).escape(),
    body('location').optional().trim().isLength({ max: 120 }).escape(),
    body('logoUrl').optional({ values: 'falsy' }).trim().isURL().withMessage('Enter a valid logo URL.'),
    validate,
  ],
  createCollective
)

router.put('/:id', param('id').isMongoId(), validate, updateCollective)
router.delete('/:id', param('id').isMongoId(), validate, deleteCollective)
router.post('/:id/follow', param('id').isMongoId(), validate, toggleFollowCollective)

// FR-07: the collective's admin accepts or rejects a request. Authorisation is
// "do you own THIS collective", checked inside the controller — a role check
// couldn't tell one collective's admin from another's.
router.post(
  '/:id/members',
  [
    param('id').isMongoId(),
    body('membershipId').isMongoId(),
    body('action').isIn(['approve', 'reject']),
    validate,
  ],
  decideMembership
)

export default router
