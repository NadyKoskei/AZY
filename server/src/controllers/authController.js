// src/controllers/authController.js
// FR-01, FR-02 / UC-01, UC-02.

import User from '../models/User.js'
import Profile from '../models/Profile.js'
import { setAuthCookie, clearAuthCookie } from '../utils/token.js'
import { httpError } from '../middleware/errorHandler.js'

// What we hand back to the client. Note it never contains the token (that's in
// the HttpOnly cookie) and never the password hash.
const publicUser = (user) => ({
  id: user._id,
  name: user.name,
  email: user.email,
  role: user.role,
})

// POST /api/auth/register — public
export async function register(req, res) {
  const { name, email, password, role } = req.body

  // "admin" is a valid role in the schema but must never be self-assigned —
  // otherwise anyone could register themselves full moderation powers.
  if (role === 'admin') throw httpError(403, 'Admin accounts cannot be self-registered.')

  // Check first so the user gets a friendly 409 instead of relying on the
  // duplicate-key error. (The unique index is still the real safety net —
  // two simultaneous signups could both pass this check.)
  if (await User.exists({ email: email.toLowerCase() })) {
    throw httpError(409, 'An account with that email already exists.')
  }

  const user = await User.create({
    name,
    email,
    passwordHash: await User.hashPassword(password), // NFR-01: bcrypt, never plaintext
    role,
  })

  // Every user gets an empty profile immediately, so FR-04 profile editing and
  // profile pages never have to handle a "profile doesn't exist yet" case.
  await Profile.create({ userId: user._id })

  // Log them straight in — no separate login step after registering.
  setAuthCookie(res, user)
  res.status(201).json({ user: publicUser(user) })
}

// POST /api/auth/login — public
export async function login(req, res) {
  const { email, password } = req.body

  // passwordHash is `select: false` in the schema, so ask for it explicitly.
  const user = await User.findOne({ email: email.toLowerCase() }).select('+passwordHash')

  // Deliberately the same message for "no such email" and "wrong password".
  // Telling them apart would let an attacker enumerate which emails exist.
  if (!user || !(await user.comparePassword(password))) {
    throw httpError(401, 'Incorrect email or password.')
  }

  if (user.isSuspended) throw httpError(403, 'This account has been suspended.')

  setAuthCookie(res, user)
  res.json({ user: publicUser(user) })
}

// GET /api/auth/me — auth
// The frontend cannot read the HttpOnly cookie, so this is how it finds out who
// is logged in after a page refresh. verifyToken already did the work.
export async function me(req, res) {
  res.json({ user: req.user })
}

// POST /api/auth/logout — auth
export async function logout(req, res) {
  clearAuthCookie(res)
  res.json({ message: 'Logged out.' })
}
