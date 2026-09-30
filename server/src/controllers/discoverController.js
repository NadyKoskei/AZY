// src/controllers/discoverController.js
// FR-20 / UC-15 — curated educational content.
// Read by everyone, written only by Admin (checkRole('admin') on the routes).

import DiscoverContent from '../models/DiscoverContent.js'
import { httpError } from '../middleware/errorHandler.js'

// GET /api/discover — auth
export async function listDiscover(req, res) {
  const filter = {}
  if (req.query.category) filter.category = req.query.category
  if (req.query.q) filter.title = { $regex: req.query.q, $options: 'i' }

  const entries = await DiscoverContent.find(filter)
    .populate('createdBy', 'name')
    .sort({ createdAt: -1 })
    .lean()

  res.json({ entries })
}

// GET /api/discover/:id — auth
export async function getDiscover(req, res) {
  const entry = await DiscoverContent.findById(req.params.id).populate('createdBy', 'name').lean()
  if (!entry) throw httpError(404, 'Article not found.')
  res.json({ entry })
}

// POST /api/discover — Admin only
export async function createDiscover(req, res) {
  const entry = await DiscoverContent.create({ ...req.body, createdBy: req.user.id })
  res.status(201).json({ entry })
}

// PUT /api/discover/:id — Admin only
export async function updateDiscover(req, res) {
  const entry = await DiscoverContent.findByIdAndUpdate(
    req.params.id,
    { $set: req.body },
    { new: true, runValidators: true } // runValidators because findByIdAndUpdate skips them by default
  )
  if (!entry) throw httpError(404, 'Article not found.')
  res.json({ entry })
}

// DELETE /api/discover/:id — Admin only
export async function deleteDiscover(req, res) {
  const entry = await DiscoverContent.findByIdAndDelete(req.params.id)
  if (!entry) throw httpError(404, 'Article not found.')
  res.json({ message: 'Article deleted.' })
}
