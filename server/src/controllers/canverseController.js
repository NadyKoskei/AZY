// src/controllers/canverseController.js
// FR-16 / UC-12 — the shared visual gallery feed.
// Browsable by all roles; only Artists can post (checkRole('artist') on POST).

import Canverse from '../models/Canverse.js'
import { httpError } from '../middleware/errorHandler.js'

const shape = (item, viewerId) => ({
  ...item,
  likeCount: item.likes?.length || 0,
  likedByMe: (item.likes || []).some((id) => String(id) === viewerId),
  isMine: String(item.artistId?._id ?? item.artistId) === viewerId,
})

// POST /api/canverses — Artist only
export async function shareArtwork(req, res) {
  const item = await Canverse.create({
    artistId: req.user.id,
    imageUrl: req.body.imageUrl,
    mediaType: req.body.mediaType || 'image',
    publicId: req.body.publicId || '',
    caption: req.body.caption,
  })

  const populated = await Canverse.findById(item._id).populate('artistId', 'name role').lean()
  res.status(201).json({ item: shape(populated, req.user.id) })
}

// GET /api/canverses?page=1 — auth. Infinite-scroll gallery.
export async function listArtworks(req, res) {
  const page = Math.max(1, Number(req.query.page) || 1)
  const limit = Math.min(60, Number(req.query.limit) || 12) // 12 fits a 3- or 4-column grid
  const skip = (page - 1) * limit

  const [items, total] = await Promise.all([
    Canverse.find().populate('artistId', 'name role').sort({ createdAt: -1 }).skip(skip).limit(limit).lean(),
    Canverse.countDocuments(),
  ])

  res.json({
    items: items.map((i) => shape(i, req.user.id)),
    page,
    hasMore: skip + items.length < total,
  })
}

// POST /api/canverses/:id/like — auth. Toggles.
export async function toggleLike(req, res) {
  const item = await Canverse.findById(req.params.id)
  if (!item) throw httpError(404, 'Artwork not found.')

  const liked = item.likes.some((id) => String(id) === req.user.id)

  await Canverse.findByIdAndUpdate(item._id,
    liked ? { $pull: { likes: req.user.id } } : { $addToSet: { likes: req.user.id } }
  )

  res.json({ liked: !liked, likeCount: item.likes.length + (liked ? -1 : 1) })
}

// DELETE /api/canverses/:id — artist who posted it, or admin
export async function deleteArtwork(req, res) {
  const item = await Canverse.findById(req.params.id)
  if (!item) throw httpError(404, 'Artwork not found.')
  if (String(item.artistId) !== req.user.id && req.user.role !== 'admin') {
    throw httpError(403, 'Not your artwork.')
  }

  await item.deleteOne()
  res.json({ message: 'Artwork removed.' })
}
