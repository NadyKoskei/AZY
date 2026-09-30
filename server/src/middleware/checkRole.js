// src/middleware/checkRole.js
// Middleware #6 (Architecture 3) — the RBAC gate.
//
// IMPORTANT, per SRS 2.2: roles control *what you may create*, not *what you
// may see*. So this is only ever applied to write endpoints (POST/PUT/DELETE).
// Every GET feed endpoint is open to any authenticated user.

export default function checkRole(...allowed) {
  return (req, res, next) => {
    // verifyToken must run first — this is a programming error, not a user one.
    if (!req.user) return res.status(401).json({ message: 'Not authenticated.' })

    // Admin is a superset: it can do anything any other role can (FR-12).
    if (req.user.role === 'admin' || allowed.includes(req.user.role)) return next()

    return res.status(403).json({
      message: `Only ${allowed.join(' or ')} accounts can do this.`,
    })
  }
}
