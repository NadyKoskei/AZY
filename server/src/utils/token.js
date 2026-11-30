// src/utils/token.js
// JWT creation + the cookie it rides in.
//
// Architecture 5: the token is stored in an HttpOnly cookie so JavaScript in
// the browser cannot read it. That removes the classic XSS "steal the token
// from localStorage" attack.

import jwt from 'jsonwebtoken'

export const AUTH_COOKIE = 'azy_token'

// Signs a token carrying only what authorisation needs: who you are and what
// role you have. Never put anything secret in a JWT — the payload is only
// signed, not encrypted, so anyone holding the token can read it.
export function signToken(user) {
  return jwt.sign(
    { id: user._id.toString(), role: user.role },
    process.env.JWT_SECRET,
    { expiresIn: process.env.JWT_EXPIRES_IN || '2h' }
  )
}

// Options for the Set-Cookie header.
function cookieOptions() {
  const isProd = process.env.NODE_ENV === 'production'
  return {
    httpOnly: true, // JS can't read it
    secure: isProd, // HTTPS only in production (NFR-02)
    // Locally the frontend (:3000) and API (:5000) are both on localhost, which
    // browsers treat as the same site — so "lax" works over plain HTTP.
    // If the two are ever hosted on different domains the cookie becomes
    // cross-site and needs SameSite=None, which browsers only accept together
    // with Secure (i.e. HTTPS). Hence the NODE_ENV switch.
    sameSite: isProd ? 'none' : 'lax',
    path: '/',
    maxAge: 2 * 60 * 60 * 1000, // 2h — keep in step with JWT_EXPIRES_IN
  }
}

// Attaches a freshly signed token to the response as a cookie.
export function setAuthCookie(res, user) {
  res.cookie(AUTH_COOKIE, signToken(user), cookieOptions())
}

// Logout = overwrite the cookie with an expired one. The same options must be
// passed or the browser treats it as a different cookie and won't clear it.
export function clearAuthCookie(res) {
  res.clearCookie(AUTH_COOKIE, { ...cookieOptions(), maxAge: undefined })
}
