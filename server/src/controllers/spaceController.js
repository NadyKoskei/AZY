// src/controllers/spaceController.js
// FR-08, FR-11 / UC-07, UC-09 — creative space listings and the geo search
// behind the map.

import Space from '../models/Space.js'
import { httpError } from '../middleware/errorHandler.js'

// POST /api/spaces — Creative Space accounts only
export async function createSpace(req, res) {
  const { name, description, address, spaceType, lat, lng, contactInfo, imageUrl } = req.body

  const space = await Space.create({
    ownerId: req.user.id,
    name, description, address, spaceType, contactInfo, imageUrl,
    // The form collects human-friendly lat/lng; MongoDB's GeoJSON wants them
    // the other way round as [longitude, latitude]. Flipping happens here, once.
    coordinates: { type: 'Point', coordinates: [Number(lng), Number(lat)] },
  })

  res.status(201).json({ space })
}

// GET /api/spaces — auth. The shared directory, browsable by every role.
export async function listSpaces(req, res) {
  const { q, type } = req.query

  const filter = {}
  if (q) filter.name = { $regex: q, $options: 'i' }
  if (type) filter.spaceType = type

  const spaces = await Space.find(filter)
    .populate('ownerId', 'name')
    .sort({ createdAt: -1 })
    .lean()

  res.json({ spaces: spaces.map((s) => decorate(s, req.user.id)) })
}

// GET /api/spaces/nearby?lat=&lng=&radius= — auth
// FR-11: spaces within a radius of a point.
export async function nearbySpaces(req, res) {
  const lat = Number(req.query.lat)
  const lng = Number(req.query.lng)
  const radiusKm = Number(req.query.radius) || 10 // sensible default for a city

  if (Number.isNaN(lat) || Number.isNaN(lng)) {
    throw httpError(400, 'lat and lng query parameters are required.')
  }

  // $nearSphere needs the 2dsphere index declared in models/Space.js — without
  // it MongoDB rejects this query. $maxDistance is in METRES, hence the * 1000.
  // Results come back already sorted nearest-first, so no .sort() is needed.
  const spaces = await Space.find({
    coordinates: {
      $nearSphere: {
        $geometry: { type: 'Point', coordinates: [lng, lat] },
        $maxDistance: radiusKm * 1000,
      },
    },
  })
    .populate('ownerId', 'name')
    .limit(100) // guard against returning the whole collection
    .lean()

  res.json({ spaces: spaces.map((s) => decorate(s, req.user.id)), radiusKm })
}

// GET /api/spaces/:id — auth
export async function getSpace(req, res) {
  const space = await Space.findById(req.params.id).populate('ownerId', 'name role').lean()
  if (!space) throw httpError(404, 'Space not found.')
  res.json({ space: decorate(space, req.user.id) })
}

// PUT /api/spaces/:id — owner only
export async function updateSpace(req, res) {
  const space = await Space.findById(req.params.id)
  if (!space) throw httpError(404, 'Space not found.')
  if (String(space.ownerId) !== req.user.id && req.user.role !== 'admin') {
    throw httpError(403, 'Not your space.')
  }

  for (const key of ['name', 'description', 'address', 'spaceType', 'contactInfo', 'imageUrl']) {
    if (req.body[key] !== undefined) space[key] = req.body[key]
  }

  // Only touch coordinates if both values were sent — a half-set point would
  // fail the schema validator.
  if (req.body.lat !== undefined && req.body.lng !== undefined) {
    space.coordinates = { type: 'Point', coordinates: [Number(req.body.lng), Number(req.body.lat)] }
  }

  await space.save()
  res.json({ space })
}

// DELETE /api/spaces/:id — owner or admin
export async function deleteSpace(req, res) {
  const space = await Space.findById(req.params.id)
  if (!space) throw httpError(404, 'Space not found.')
  if (String(space.ownerId) !== req.user.id && req.user.role !== 'admin') {
    throw httpError(403, 'Not your space.')
  }

  await space.deleteOne()
  res.json({ message: 'Space deleted.' })
}

// POST /api/spaces/:id/follow — auth. Toggles following (FR-10).
export async function toggleFollowSpace(req, res) {
  const space = await Space.findById(req.params.id)
  if (!space) throw httpError(404, 'Space not found.')

  const following = space.followers.some((id) => String(id) === req.user.id)

  await Space.findByIdAndUpdate(space._id,
    following
      ? { $pull: { followers: req.user.id } }
      : { $addToSet: { followers: req.user.id } }
  )

  res.json({ following: !following })
}

// Adds the per-viewer flags the UI needs, and flips coordinates back to the
// [lat, lng] order Leaflet expects — so no React component has to remember it.
function decorate(space, viewerId) {
  const [lng, lat] = space.coordinates?.coordinates ?? [null, null]
  return {
    ...space,
    lat,
    lng,
    followerCount: space.followers?.length || 0,
    isFollowedByMe: (space.followers || []).some((id) => String(id) === viewerId),
    isMine: String(space.ownerId?._id ?? space.ownerId) === viewerId,
  }
}
