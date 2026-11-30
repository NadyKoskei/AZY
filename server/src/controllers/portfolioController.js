// src/controllers/portfolioController.js
// FR-05 / UC-04 — artist portfolio items.

import Portfolio from '../models/Portfolio.js'
import { httpError } from '../middleware/errorHandler.js'

// POST /api/portfolios — Artist only
export async function createPortfolioItem(req, res) {
  // Explicit field list rather than { ...req.body }: spreading would let a
  // client set userId, publicId or any other schema field directly.
  const item = await Portfolio.create({
    userId: req.user.id, // never trust a userId sent from the client
    title: req.body.title,
    description: req.body.description,
    mediaUrl: req.body.mediaUrl,
    mediaType: req.body.mediaType || 'image',
    publicId: req.body.publicId || '',
    year: req.body.year,
    medium: req.body.medium,
  })
  res.status(201).json({ item })
}

// GET /api/portfolios/:userId — any authenticated user
// Portfolios are public within the platform (SRS 2.2: shared visibility).
export async function getPortfolio(req, res) {
  const items = await Portfolio.find({ userId: req.params.userId }).sort({ createdAt: -1 })
  res.json({ items })
}

// PUT /api/portfolios/:id — owner only
export async function updatePortfolioItem(req, res) {
  const item = await Portfolio.findById(req.params.id)
  if (!item) throw httpError(404, 'Portfolio item not found.')
  if (String(item.userId) !== req.user.id) throw httpError(403, 'Not your portfolio item.')

  // Whitelist the editable fields — assigning req.body wholesale would let a
  // client overwrite userId or _id.
  for (const key of ['title', 'description', 'mediaUrl', 'mediaType', 'year', 'medium']) {
    if (req.body[key] !== undefined) item[key] = req.body[key]
  }

  await item.save() // save() runs schema validators; findByIdAndUpdate wouldn't by default
  res.json({ item })
}

// DELETE /api/portfolios/:id — owner or admin
export async function deletePortfolioItem(req, res) {
  const item = await Portfolio.findById(req.params.id)
  if (!item) throw httpError(404, 'Portfolio item not found.')
  if (String(item.userId) !== req.user.id && req.user.role !== 'admin') {
    throw httpError(403, 'Not your portfolio item.')
  }

  await item.deleteOne()
  res.json({ message: 'Deleted.' })
}
