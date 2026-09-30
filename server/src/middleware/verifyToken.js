// src/middleware/verifyToken.js
// Middleware #5 in the stack (Architecture 3). Anything mounted behind this is
// authenticated-only.

import jwt from 'jsonwebtoken'
import { AUTH_COOKIE } from '../utils/token.js'
import User from '../models/User.js'

export default async function verifyToken(req, res, next) {
  // Normally the token arrives in the HttpOnly cookie. The Authorization
  // header fallback exists so you can test endpoints in Postman/curl.
  const bearer = req.headers.authorization?.startsWith('Bearer ')
    ? req.headers.authorization.slice(7)
    : null
  const token = req.cookies?.[AUTH_COOKIE] || bearer

  if (!token) return res.status(401).json({ message: 'Not authenticated.' })

  try {
    // Throws if the token is expired or the signature doesn't match our secret.
    const payload = jwt.verify(token, process.env.JWT_SECRET)

    // Re-read the user on every request so a deleted or suspended account
    // loses access immediately instead of staying valid until the JWT expires.
    const user = await User.findById(payload.id).select('name email role isSuspended')
    if (!user) return res.status(401).json({ message: 'Account no longer exists.' })
    if (user.isSuspended) return res.status(403).json({ message: 'Account suspended.' })

    // Everything downstream (controllers, checkRole) reads req.user.
    req.user = { id: user._id.toString(), name: user.name, email: user.email, role: user.role }
    next()
  } catch {
    return res.status(401).json({ message: 'Session expired. Please log in again.' })
  }
}
