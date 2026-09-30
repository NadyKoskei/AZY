// src/routes/userRoutes.js — mounted at /api/users. FR-04.

import { Router } from 'express'
import { body, param } from 'express-validator'
import validate from '../middleware/validate.js'
import { getUser, updateUser, toggleFollowUser, mySummary } from '../controllers/userController.js'

const router = Router()
// verifyToken is applied once when this router is mounted in app.js, so every
// route below is authenticated. Note there is NO checkRole here: viewing and
// editing your own profile is something all roles do (SRS 2.2).

// Must come before '/:id' — otherwise Express would treat "me" as an :id and
// the ObjectId validator would reject it.
router.get('/me/summary', mySummary)

router.get('/:id', param('id').isMongoId(), validate, getUser)

router.put(
  '/:id',
  [
    param('id').isMongoId(),
    body('name').optional().trim().isLength({ min: 1, max: 80 }).escape(),
    body('bio').optional().trim().isLength({ max: 600 }).escape(),
    body('location').optional().trim().isLength({ max: 120 }).escape(),
    body('discipline').optional().trim().isLength({ max: 80 }).escape(),
    // isURL is skipped for the empty string so a user can clear their image.
    body('profileImage').optional({ values: 'falsy' }).trim().isURL().withMessage('Enter a valid image URL.'),
    validate,
  ],
  updateUser
)

router.post('/:id/follow', param('id').isMongoId(), validate, toggleFollowUser)

export default router
