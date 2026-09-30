// src/middleware/validate.js
// Middleware #4 (Architecture 3) — the express-validator result handler.
//
// express-validator works in two halves: the rule chains (declared per route,
// e.g. body('email').isEmail()) collect errors onto the request, and then THIS
// middleware inspects them and rejects with 400. Put it last in a route's
// validator array. NFR-03 requires it on every endpoint that takes input.

import { validationResult } from 'express-validator'

export default function validate(req, res, next) {
  const result = validationResult(req)
  if (result.isEmpty()) return next()

  // Return a field -> message map so the React forms can highlight the exact
  // input that failed, instead of showing one generic error.
  const errors = {}
  for (const e of result.array()) {
    if (!errors[e.path]) errors[e.path] = e.msg
  }

  return res.status(400).json({ message: 'Please check the highlighted fields.', errors })
}

// A tiny reusable rule: rejects anything that isn't a valid 24-char Mongo
// ObjectId, so a bad :id never reaches Mongoose and throws a CastError.
export const isObjectId = (value) => /^[a-f\d]{24}$/i.test(value)
