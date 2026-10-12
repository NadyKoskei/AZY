// src/middleware/errorHandler.js
// The last middleware Express runs. Express 5 automatically forwards rejected
// promises from async handlers here, which is why no controller in this project
// needs its own try/catch — one place turns any throw into a clean JSON reply.

// 404 for a URL that matched no route.
export function notFound(req, res) {
  res.status(404).json({ message: `No API route for ${req.method} ${req.originalUrl}` })
}

// Express identifies an error handler by its four arguments — `next` must stay
// in the signature even though it is unused.
export default function errorHandler(err, req, res, next) { // eslint-disable-line no-unused-vars
  // Mongoose: a malformed ObjectId in a URL or body.
  if (err.name === 'CastError') {
    return res.status(400).json({ message: `Invalid ${err.path}.` })
  }

  // Mongoose: a schema rule (required, enum, maxlength...) failed.
  if (err.name === 'ValidationError') {
    const errors = Object.fromEntries(
      Object.values(err.errors).map((e) => [e.path, e.message])
    )
    return res.status(400).json({ message: 'Please check the highlighted fields.', errors })
  }

  // multer (file uploads). Its errors arrive as MulterError with a `code`,
  // and the default message ("File too large") is not something to show a user
  // without context about what the actual limit is.
  if (err.name === 'MulterError') {
    const messages = {
      LIMIT_FILE_SIZE: 'That file is larger than the 50MB limit.',
      LIMIT_FILE_COUNT: 'Upload one file at a time.',
      LIMIT_UNEXPECTED_FILE: 'Unexpected file field.',
    }
    return res.status(400).json({ message: messages[err.code] || 'That file could not be uploaded.' })
  }

  // Thrown by multer's fileFilter for a disallowed MIME type.
  if (err.message === 'Only photos and videos can be uploaded.') {
    return res.status(400).json({ message: err.message })
  }

  // MongoDB duplicate-key error — in this app that means a taken email (FR-01).
  if (err.code === 11000) {
    const field = Object.keys(err.keyPattern || { field: 1 })[0]
    return res.status(409).json({ message: `That ${field} is already in use.` })
  }

  // Errors we threw deliberately carry a status; anything else is a real bug.
  const status = err.status || 500
  if (status >= 500) console.error('[error]', err)

  res.status(status).json({
    message: status >= 500 ? 'Something went wrong on our side.' : err.message,
  })
}

// Helper for throwing an intentional HTTP error from a controller:
//   if (!listing) throw httpError(404, 'Listing not found.')
export function httpError(status, message) {
  const err = new Error(message)
  err.status = status
  return err
}
