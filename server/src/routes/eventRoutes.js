// src/routes/eventRoutes.js — mounted at /api/events. FR-09, FR-10.

import { Router } from 'express'
import { body, param } from 'express-validator'
import validate from '../middleware/validate.js'
import checkRole from '../middleware/checkRole.js'
import { createEvent, listEvents, deleteEvent } from '../controllers/eventController.js'

const router = Router()

// The shared events page — every role reads it (SRS 2.2).
router.get('/', listEvents)

// Only Collective and Space accounts publish events. The controller then also
// checks they own the specific collective/space they're posting on behalf of.
router.post(
  '/',
  checkRole('collective', 'space'),
  [
    body('title').trim().notEmpty().withMessage('Give the event a title.').isLength({ max: 140 }).escape(),
    body('description').optional().trim().isLength({ max: 1200 }).escape(),
    body('date').isISO8601().withMessage('Pick a date.').toDate(),
    body('location').optional().trim().isLength({ max: 200 }).escape(),
    body('imageUrl').optional({ values: 'falsy' }).trim().isURL(),
    body('ticketUrl').optional({ values: 'falsy' }).trim().isURL().withMessage('Enter a valid URL.'),
    validate,
  ],
  createEvent
)

router.delete('/:id', param('id').isMongoId(), validate, deleteEvent)

export default router
