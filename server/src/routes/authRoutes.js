// src/routes/authRoutes.js
// Mounted at /api/auth. The only two public endpoints in the whole API.

import { Router } from 'express'
import { body } from 'express-validator'
import validate from '../middleware/validate.js'
import verifyToken from '../middleware/verifyToken.js'
import { register, login, me, logout } from '../controllers/authController.js'

const router = Router()

// FR-01. The validator chain here is the NFR-03 input-sanitisation layer:
// .trim()/.escape() neutralise stray HTML, .normalizeEmail() lowercases, and
// validate() turns any failure into a 400 before the controller ever runs.
router.post(
  '/register',
  [
    body('name').trim().notEmpty().withMessage('Name is required.').isLength({ max: 80 }).escape(),
    body('email').trim().isEmail().withMessage('Enter a valid email.').normalizeEmail(),
    // 8 characters is the practical minimum for a password users will remember.
    body('password').isLength({ min: 8 }).withMessage('Use at least 8 characters.'),
    body('role').isIn(['artist', 'collective', 'space', 'enthusiast'])
      .withMessage('Choose a role.'),
    validate,
  ],
  register
)

// FR-02. No length rule on the password here — an existing account's password
// must be accepted as-is even if the policy later changes.
router.post(
  '/login',
  [
    body('email').trim().isEmail().withMessage('Enter a valid email.').normalizeEmail(),
    body('password').notEmpty().withMessage('Enter your password.'),
    validate,
  ],
  login
)

// How the React app discovers who is logged in — it cannot read the HttpOnly cookie.
router.get('/me', verifyToken, me)
router.post('/logout', verifyToken, logout)

export default router
