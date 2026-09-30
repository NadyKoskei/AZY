// src/routes/discoverRoutes.js — mounted at /api/discover. FR-20.

import { Router } from 'express'
import { body, param } from 'express-validator'
import validate from '../middleware/validate.js'
import checkRole from '../middleware/checkRole.js'
import {
  listDiscover, getDiscover, createDiscover, updateDiscover, deleteDiscover,
} from '../controllers/discoverController.js'

const router = Router()

const CATEGORIES = ['Art Movements', 'Techniques', 'Kenyan Art History', 'Careers', 'Materials']

// Reading: every role (UC-15).
router.get('/', listDiscover)
router.get('/:id', param('id').isMongoId(), validate, getDiscover)

// Writing: Admin only. Discover is the platform's editorial voice, not a
// user-generated feed (SRS 2.2).
const articleRules = [
  body('title').trim().notEmpty().withMessage('Add a title.').isLength({ max: 160 }).escape(),
  body('body').trim().notEmpty().withMessage('Add the article text.').isLength({ max: 8000 }),
  body('category').optional().isIn(CATEGORIES),
  body('imageUrl').optional({ values: 'falsy' }).trim().isURL(),
  validate,
]

router.post('/', checkRole('admin'), articleRules, createDiscover)
router.put('/:id', checkRole('admin'), [param('id').isMongoId(), ...articleRules], updateDiscover)
router.delete('/:id', checkRole('admin'), param('id').isMongoId(), validate, deleteDiscover)

export default router
