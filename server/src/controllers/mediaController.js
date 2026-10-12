// src/controllers/mediaController.js
// The upload library that sits on a user's own profile.
//
// THE TWO-STEP FLOW, which is the whole point of this file:
//   upload  →  the file goes to Cloudinary, a Media document records the URL.
//              Private to the uploader. Nothing public has changed.
//   publish →  the user picks a destination, and only then does a Canverse /
//              Portfolio / Converse document get created carrying that URL.
//
// Keeping them apart means a half-finished upload never shows up in a public
// feed, and the user gets to review a video before the world sees it.

import Media from '../models/Media.js'
import Canverse from '../models/Canverse.js'
import Portfolio from '../models/Portfolio.js'
import ConversePost from '../models/ConversePost.js'
import { uploadBuffer, destroyAsset, MEDIA_FOLDER } from '../config/cloudinary.js'
import { httpError } from '../middleware/errorHandler.js'

// What the frontend receives. Never leak Cloudinary's full raw response — it
// includes internal fields and a signature we have no reason to publish.
const shape = (m) => ({
  _id: m._id,
  url: m.url,
  resourceType: m.resourceType,
  format: m.format,
  bytes: m.bytes,
  width: m.width,
  height: m.height,
  duration: m.duration,
  title: m.title,
  caption: m.caption,
  postedTo: (m.postedTo || []).map((p) => ({ target: p.target, targetId: p.targetId })),
  isPosted: (m.postedTo || []).length > 0,
  createdAt: m.createdAt,
})

// POST /api/media — auth. multer has already put the file on req.file.
export async function uploadMedia(req, res) {
  if (!req.file) throw httpError(400, 'Choose a photo or video to upload.')

  // multer's fileFilter already rejected anything that is not image/* or
  // video/*, so this only has to decide which of the two it is.
  const resourceType = req.file.mimetype.startsWith('video/') ? 'video' : 'image'

  let result
  try {
    // One sub-folder per user keeps the Cloudinary library navigable and makes
    // it obvious whose file is whose when debugging.
    result = await uploadBuffer(req.file.buffer, {
      folder: `${MEDIA_FOLDER}/${req.user.id}`,
      resourceType,
    })
  } catch (err) {
    // Cloudinary's own errors are not safe to show verbatim (they can contain
    // the account's cloud name and API details), so translate them.
    console.error('[media] cloudinary upload failed:', err.message)
    throw httpError(502, 'Upload failed. Check your connection and try again.')
  }

  const media = await Media.create({
    ownerId: req.user.id,
    url: result.secure_url,
    publicId: result.public_id,
    resourceType,
    format: result.format || '',
    bytes: result.bytes || 0,
    width: result.width || 0,
    height: result.height || 0,
    duration: result.duration || 0,
    title: req.body.title?.trim() || '',
    caption: req.body.caption?.trim() || '',
  })

  res.status(201).json({ media: shape(media) })
}

// GET /api/media/mine — auth. The library shown on your own profile.
export async function listMyMedia(req, res) {
  const items = await Media.find({ ownerId: req.user.id }).sort({ createdAt: -1 }).limit(100).lean()
  res.json({ media: items.map(shape) })
}

// PATCH /api/media/:id — auth, owner only. Rename / re-caption before posting.
export async function updateMedia(req, res) {
  const media = await Media.findById(req.params.id)
  if (!media) throw httpError(404, 'Media not found.')
  if (String(media.ownerId) !== req.user.id) throw httpError(403, 'Not your media.')

  if (req.body.title !== undefined) media.title = req.body.title
  if (req.body.caption !== undefined) media.caption = req.body.caption

  await media.save()
  res.json({ media: shape(media) })
}

// DELETE /api/media/:id — auth, owner or admin.
// Removes the file from Cloudinary as well, so we stop paying to store it.
export async function deleteMedia(req, res) {
  const media = await Media.findById(req.params.id)
  if (!media) throw httpError(404, 'Media not found.')
  if (String(media.ownerId) !== req.user.id && req.user.role !== 'admin') {
    throw httpError(403, 'Not your media.')
  }

  // Posts that already carry this URL would be left showing a broken image, so
  // make the user unpublish first rather than silently breaking their feed.
  if (media.postedTo.length > 0) {
    throw httpError(
      409,
      'This media is used by a post. Delete the post first, then remove the file.'
    )
  }

  // Cloudinary first: if the local record went first and this failed, the file
  // would be orphaned in the account with nothing left pointing at it.
  try {
    await destroyAsset(media.publicId, media.resourceType)
  } catch (err) {
    console.error('[media] cloudinary delete failed:', err.message)
    throw httpError(502, 'Could not remove the file from storage. Try again.')
  }

  await media.deleteOne()
  res.json({ message: 'Removed.' })
}

// POST /api/media/:id/publish — auth, owner only.
// Body: { target: 'canverse' | 'portfolio' | 'converse', caption?, title?, ... }
//
// This is the "post it" button. The role rules are the same ones the dedicated
// routes enforce (SRS 2.2) — publishing through here must not become a way
// around them, which is why each branch re-checks the role itself rather than
// relying on a single checkRole() on the route.
export async function publishMedia(req, res) {
  const media = await Media.findById(req.params.id)
  if (!media) throw httpError(404, 'Media not found.')
  if (String(media.ownerId) !== req.user.id) throw httpError(403, 'Not your media.')

  const { target } = req.body
  const isArtist = req.user.role === 'artist' || req.user.role === 'admin'

  // Same media, same destination, twice — almost always a double-click.
  if (media.postedTo.some((p) => p.target === target)) {
    throw httpError(409, `This is already posted to ${target}.`)
  }

  let created
  let link

  if (target === 'canverse') {
    // FR-16: only Artists may post to the shared gallery.
    if (!isArtist) throw httpError(403, 'Only artist accounts can post to Canverses.')

    created = await Canverse.create({
      artistId: req.user.id,
      imageUrl: media.url,
      mediaType: media.resourceType,
      publicId: media.publicId,
      caption: req.body.caption ?? media.caption,
    })
    link = `/canverses`
  } else if (target === 'portfolio') {
    // FR-05: a portfolio belongs to an Artist.
    if (!isArtist) throw httpError(403, 'Only artist accounts have a portfolio.')

    created = await Portfolio.create({
      userId: req.user.id,
      title: req.body.title?.trim() || media.title || 'Untitled',
      description: req.body.description ?? media.caption,
      mediaUrl: media.url,
      mediaType: media.resourceType,
      publicId: media.publicId,
      year: req.body.year || undefined,
      medium: req.body.medium || '',
    })
    link = `/portfolio/${req.user.id}`
  } else if (target === 'converse') {
    // FR-15: every role posts to Converse, so no role check here.
    const content = (req.body.content ?? media.caption ?? '').trim()
    if (!content) throw httpError(400, 'Write something to go with the media.')

    created = await ConversePost.create({
      authorId: req.user.id,
      content,
      imageUrl: media.url,
      mediaType: media.resourceType,
    })
    link = `/converse`
  } else {
    throw httpError(400, 'Choose where to post this: canverse, portfolio or converse.')
  }

  media.postedTo.push({ target, targetId: created._id })
  await media.save()

  res.status(201).json({ media: shape(media), link })
}

// DELETE /api/media/:id/publish/:target — auth, owner only.
// Takes a published item back down and frees the media to be posted again.
export async function unpublishMedia(req, res) {
  const media = await Media.findById(req.params.id)
  if (!media) throw httpError(404, 'Media not found.')
  if (String(media.ownerId) !== req.user.id) throw httpError(403, 'Not your media.')

  const placement = media.postedTo.find((p) => p.target === req.params.target)
  if (!placement) throw httpError(404, 'That post no longer exists.')

  const MODELS = { canverse: Canverse, portfolio: Portfolio, converse: ConversePost }
  // deleteOne rather than findByIdAndDelete: if the post was already removed
  // from its own page, this is a no-op instead of a 404, and we still get to
  // clean up the stale placement below.
  await MODELS[req.params.target].deleteOne({ _id: placement.targetId })

  media.postedTo = media.postedTo.filter((p) => p.target !== req.params.target)
  await media.save()

  res.json({ media: shape(media) })
}
