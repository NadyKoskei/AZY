// src/app.js
// Builds the Express application: the middleware stack in the exact order from
// Architecture 3, then every route module. Kept separate from server.js so the
// app can be imported by tests without opening a port.

import express from 'express'
import cors from 'cors'
import helmet from 'helmet'
import rateLimit from 'express-rate-limit'
import cookieParser from 'cookie-parser'

import verifyToken from './middleware/verifyToken.js'
import errorHandler, { notFound } from './middleware/errorHandler.js'

import authRoutes from './routes/authRoutes.js'
import userRoutes from './routes/userRoutes.js'
import portfolioRoutes from './routes/portfolioRoutes.js'
import collectiveRoutes from './routes/collectiveRoutes.js'
import membershipRoutes from './routes/membershipRoutes.js'
import spaceRoutes from './routes/spaceRoutes.js'
import eventRoutes from './routes/eventRoutes.js'
import notificationRoutes from './routes/notificationRoutes.js'
import converseRoutes from './routes/converseRoutes.js'
import canverseRoutes from './routes/canverseRoutes.js'
import marketplaceRoutes from './routes/marketplaceRoutes.js'
import discoverRoutes from './routes/discoverRoutes.js'
import adminRoutes from './routes/adminRoutes.js'
import mediaRoutes from './routes/mediaRoutes.js'
import { search, personalFeed } from './controllers/searchController.js'

const app = express()

// Tells Express to read the client's real IP from the X-Forwarded-For header
// when there is one proxy in front of us. Locally there isn't, so this changes
// nothing — but the rate limiter below counts attempts per IP, and behind any
// reverse proxy without this it would see one address for everybody.
app.set('trust proxy', 1)

// --- Middleware stack (Architecture 3, in order) --------------------------

// 1. Parse JSON request bodies. The size limit stops someone posting a huge
//    payload to exhaust memory.
app.use(express.json({ limit: '200kb' }))

// 2. CORS — only the frontend origin may call this API, and credentials:true is
//    what permits the auth cookie to travel with the request.
app.use(cors({
  origin: process.env.CLIENT_ORIGIN?.split(',').map((o) => o.trim()) || 'http://localhost:3000',
  credentials: true,
}))

// 3. Secure HTTP headers (X-Frame-Options, HSTS, no-sniff, ...). One line for a
//    meaningful chunk of NFR-02.
app.use(helmet())

// Reads the Cookie header into req.cookies so verifyToken can find the JWT.
app.use(cookieParser())

// Steps 4 (express-validator) and 6 (checkRole) are applied per-route, since
// each endpoint validates different fields and allows different roles.

// Brute-force protection on the only public endpoints (NFR-02). 20 attempts per
// IP per 15 minutes is far above what a real person needs and far below what a
// password-guessing script needs.
const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 20,
  standardHeaders: 'draft-7',
  legacyHeaders: false,
  message: { message: 'Too many attempts. Please try again in 15 minutes.' },
})

// Uploads are the one expensive endpoint: each one holds a file in this
// process's memory and then costs Cloudinary bandwidth. A separate, looser
// limit keeps a runaway client from draining either.
const uploadLimiter = rateLimit({
  windowMs: 60 * 60 * 1000,
  limit: 60, // 60 uploads per hour per IP
  standardHeaders: 'draft-7',
  legacyHeaders: false,
  message: { message: 'Too many uploads. Please wait a few minutes.' },
})

// --- Routes ---------------------------------------------------------------

// Uptime probe for Render's health check — must stay outside the auth wall.
app.get('/api/health', (req, res) => res.json({ status: 'ok', time: new Date().toISOString() }))

// The only public routes: register and login.
app.use('/api/auth', authLimiter, authRoutes)

// 5. verifyToken — everything mounted below this line requires a valid JWT.
//    Roles are then checked individually, because per SRS 2.2 every role can
//    *see* every section; only some can *post* to it.
app.use('/api/users', verifyToken, userRoutes)
app.use('/api/portfolios', verifyToken, portfolioRoutes)
app.use('/api/collectives', verifyToken, collectiveRoutes)
app.use('/api/memberships', verifyToken, membershipRoutes)
app.use('/api/spaces', verifyToken, spaceRoutes)
app.use('/api/events', verifyToken, eventRoutes)
app.use('/api/notifications', verifyToken, notificationRoutes)
app.use('/api/converse', verifyToken, converseRoutes)
app.use('/api/canverses', verifyToken, canverseRoutes)
app.use('/api/marketplace', verifyToken, marketplaceRoutes)
app.use('/api/discover', verifyToken, discoverRoutes)
app.use('/api/admin', verifyToken, adminRoutes)

// Cloudinary-backed upload library (photos and videos) behind a user's profile.
// multer parses the multipart body inside these routes — express.json() above
// deliberately ignores multipart, so the two do not conflict.
app.use('/api/media', verifyToken, uploadLimiter, mediaRoutes)

// Two single-endpoint features that don't warrant their own route file.
app.get('/api/search', verifyToken, search) // FR-13
app.get('/api/feed', verifyToken, personalFeed) // FR-14

// --- Error handling (must be last) ---------------------------------------
app.use(notFound)
app.use(errorHandler)

export default app
