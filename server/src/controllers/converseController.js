// src/controllers/converseController.js
// FR-15 / UC-11 — the shared conversation feed. EVERY authenticated role posts
// here equally, including Enthusiasts (SRS 2.2), so there is no checkRole on
// any of these routes.

import ConversePost from '../models/ConversePost.js'
import { httpError } from '../middleware/errorHandler.js'
import { notifyOne } from '../utils/notify.js'

// Reused by every response so the shape the frontend receives is identical
// whether a post came from the feed or from a fresh create.
const shape = (post, viewerId) => ({
  ...post,
  likeCount: post.likes?.length || 0,
  likedByMe: (post.likes || []).some((id) => String(id) === viewerId),
  replyCount: post.replies?.length || 0,
  isMine: String(post.authorId?._id ?? post.authorId) === viewerId,
})

// POST /api/converse — auth
export async function createPost(req, res) {
  const post = await ConversePost.create({
    authorId: req.user.id,
    content: req.body.content,
    imageUrl: req.body.imageUrl,
    mediaType: req.body.mediaType || 'image',
  })

  // Re-read with the author populated so the new post can be rendered
  // immediately without the client needing a second request.
  const populated = await ConversePost.findById(post._id).populate('authorId', 'name role').lean()
  res.status(201).json({ post: shape(populated, req.user.id) })
}

// GET /api/converse?page=1&limit=10 — auth
// Paginated because the feed grows without bound (Architecture: "get paginated feed").
export async function listPosts(req, res) {
  const page = Math.max(1, Number(req.query.page) || 1)
  const limit = Math.min(50, Number(req.query.limit) || 10) // cap so a client can't ask for everything
  const skip = (page - 1) * limit

  const [posts, total] = await Promise.all([
    ConversePost.find()
      .populate('authorId', 'name role')
      .populate('replies.authorId', 'name role') // populates inside the embedded array
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit)
      .lean(),
    ConversePost.countDocuments(),
  ])

  res.json({
    posts: posts.map((p) => shape(p, req.user.id)),
    page,
    // Lets the UI decide whether to show a "Load more" button.
    hasMore: skip + posts.length < total,
    total,
  })
}

// POST /api/converse/:id/reply — auth
export async function replyToPost(req, res) {
  const post = await ConversePost.findById(req.params.id)
  if (!post) throw httpError(404, 'Post not found.')

  // Pushing onto the embedded array — the reply lives inside this document.
  post.replies.push({ authorId: req.user.id, content: req.body.content })
  await post.save()

  // Don't notify people about their own replies.
  if (String(post.authorId) !== req.user.id) {
    await notifyOne(post.authorId, {
      message: `${req.user.name} replied to your post.`,
      type: 'reply',
      link: '/converse',
    })
  }

  const populated = await ConversePost.findById(post._id)
    .populate('authorId', 'name role')
    .populate('replies.authorId', 'name role')
    .lean()

  res.status(201).json({ post: shape(populated, req.user.id) })
}

// POST /api/converse/:id/like — auth. Toggles.
export async function toggleLike(req, res) {
  const post = await ConversePost.findById(req.params.id)
  if (!post) throw httpError(404, 'Post not found.')

  const liked = post.likes.some((id) => String(id) === req.user.id)

  // $addToSet is idempotent, so a double-click can't add two likes.
  await ConversePost.findByIdAndUpdate(post._id,
    liked ? { $pull: { likes: req.user.id } } : { $addToSet: { likes: req.user.id } }
  )

  res.json({ liked: !liked, likeCount: post.likes.length + (liked ? -1 : 1) })
}

// POST /api/converse/:id/flag — auth. Sends it to the admin queue (FR-12).
export async function flagPost(req, res) {
  const post = await ConversePost.findByIdAndUpdate(req.params.id, { isFlagged: true })
  if (!post) throw httpError(404, 'Post not found.')
  res.json({ message: 'Reported to moderators. Thank you.' })
}

// DELETE /api/converse/:id — author or admin
export async function deletePost(req, res) {
  const post = await ConversePost.findById(req.params.id)
  if (!post) throw httpError(404, 'Post not found.')
  if (String(post.authorId) !== req.user.id && req.user.role !== 'admin') {
    throw httpError(403, 'You can only delete your own posts.')
  }

  await post.deleteOne()
  res.json({ message: 'Post deleted.' })
}
