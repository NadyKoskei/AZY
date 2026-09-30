// src/routes/spaceRoutes.js — mounted at /api/spaces. FR-08, FR-11.

import { Router } from 'express'
import { body, param, query } from 'express-validator'
import validate from '../middleware/validate.js'
import checkRole from '../middleware/checkRole.js'
import {
  createSpace, listSpaces, nearbySpaces, getSpace,
  updateSpace, deleteSpace, toggleFollowSpace,
} from '../controllers/spaceController.js'

const router = Router()

router.get('/', listSpaces)

// Declared BEFORE '/:id' so "nearby" isn't captured as an id.
router.get(
  '/nearby',
  [
    query('lat').isFloat({ min: -90, max: 90 }).withMessage('Valid latitude required.'),
    query('lng').isFloat({ min: -180, max: 180 }).withMessage('Valid longitude required.'),
    query('radius').optional().isFloat({ min: 0.1, max: 500 }), // kilometres
    validate,
  ],
  nearbySpaces
)

router.get('/:id', param('id').isMongoId(), validate, getSpace)

// UC-07: only a Creative Space account lists a space.
router.post(
  '/',
  checkRole('space'),
  [
    body('name').trim().notEmpty().withMessage('Name the space.').isLength({ max: 120 }).escape(),
    body('description').optional().trim().isLength({ max: 800 }).escape(),
    body('address').optional().trim().isLength({ max: 200 }).escape(),
    body('spaceType').optional().trim().isLength({ max: 60 }).escape(),
    // Required at creation because FR-11's map needs a point to pin.
    body('lat').isFloat({ min: -90, max: 90 }).withMessage('Pick a location on the map.'),
    body('lng').isFloat({ min: -180, max: 180 }).withMessage('Pick a location on the map.'),
    body('contactInfo.email').optional({ values: 'falsy' }).trim().isEmail().normalizeEmail(),
    body('contactInfo.phone').optional().trim().isLength({ max: 30 }).escape(),
    body('imageUrl').optional({ values: 'falsy' }).trim().isURL(),
    validate,
  ],
  createSpace
)

router.put('/:id', checkRole('space'), param('id').isMongoId(), validate, updateSpace)
router.delete('/:id', param('id').isMongoId(), validate, deleteSpace)
router.post('/:id/follow', param('id').isMongoId(), validate, toggleFollowSpace)

export default router
