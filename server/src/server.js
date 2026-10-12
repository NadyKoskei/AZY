// src/server.js
// Entry point: load environment variables, connect to MongoDB, then listen.

// dotenv must run before anything that reads process.env — hence this import
// sits above the others and app.js is imported after it has executed.
import 'dotenv/config'

import connectDB from './config/db.js'
import app from './app.js'

const PORT = process.env.PORT || 5000

// Fail at boot on missing secrets, the same way config/db.js does for the
// database URI. Without this check a blank JWT_SECRET starts the server
// perfectly happily and then throws "secretOrPrivateKey must have a value" on
// the first login attempt — a 500 that tells you nothing about the real cause.
if (!process.env.JWT_SECRET) {
  console.error('[server] JWT_SECRET is missing. Copy .env.example to .env and fill it in.')
  console.error('[server] Generate one with:')
  console.error('[server]   node -e "console.log(require(\'crypto\').randomBytes(48).toString(\'hex\'))"')
  process.exit(1)
}

// Connect FIRST, listen SECOND. If Atlas is unreachable the process exits
// instead of accepting requests it cannot serve. The usual cause of a failure
// here is your current IP not being on the Atlas Network Access list.
try {
  await connectDB()
  app.listen(PORT, () => {
    console.log(`[server] AZY API listening on http://localhost:${PORT}`)
    console.log(`[server] allowing requests from ${process.env.CLIENT_ORIGIN}`)
  })
} catch (err) {
  console.error('[server] failed to start:', err.message)
  process.exit(1)
}

// A rejected promise nobody caught would otherwise leave the process running in
// a broken but silent state. Crash loudly instead, so `npm run dev` restarts
// and you actually see what went wrong.
process.on('unhandledRejection', (reason) => {
  console.error('[server] unhandled rejection:', reason)
  process.exit(1)
})
