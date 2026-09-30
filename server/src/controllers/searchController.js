// src/controllers/searchController.js
// FR-13 (search across everything) and FR-14 (personalised feed).

import User from '../models/User.js'
import Collective from '../models/Collective.js'
import Space from '../models/Space.js'
import Event from '../models/Event.js'
import MarketplaceListing from '../models/MarketplaceListing.js'
import ConversePost from '../models/ConversePost.js'
import Canverse from '../models/Canverse.js'

// GET /api/search?q= — auth
// FR-13: one keyword hits artists, collectives, spaces, events, marketplace and
// converse. All six queries run concurrently so the whole thing costs roughly
// one round-trip (NFR-04).
export async function search(req, res) {
  const q = (req.query.q || '').trim()
  if (q.length < 2) return res.json({ results: {}, query: q })

  // Escape regex metacharacters — otherwise a user typing "(" would crash the
  // query, and a crafted pattern could cause catastrophic backtracking.
  const rx = { $regex: q.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), $options: 'i' }
  const LIMIT = 8 // a few of each kind, not an exhaustive dump

  const [users, collectives, spaces, events, listings, posts] = await Promise.all([
    User.find({ name: rx }).select('name role').limit(LIMIT).lean(),
    Collective.find({ $or: [{ name: rx }, { category: rx }] }).select('name logoUrl category').limit(LIMIT).lean(),
    Space.find({ $or: [{ name: rx }, { address: rx }] }).select('name address imageUrl').limit(LIMIT).lean(),
    Event.find({ title: rx }).select('title date location').limit(LIMIT).lean(),
    MarketplaceListing.find({ title: rx }).select('title price currency imageUrls').limit(LIMIT).lean(),
    ConversePost.find({ content: rx }).populate('authorId', 'name').select('content createdAt').limit(LIMIT).lean(),
  ])

  res.json({ query: q, results: { users, collectives, spaces, events, listings, posts } })
}

// GET /api/feed — auth
// FR-14: activity from the people, collectives and spaces you follow.
// Priority is Low in the SRS, so this stays simple: recent items from followed
// sources, merged and sorted by time rather than by any ranking algorithm.
export async function personalFeed(req, res) {
  const me = await User.findById(req.user.id).select('following').lean()
  const following = me?.following ?? []

  // Which collectives/spaces has this user followed? Their events belong here.
  const [followedCollectives, followedSpaces] = await Promise.all([
    Collective.find({ followers: req.user.id }).distinct('_id'),
    Space.find({ followers: req.user.id }).distinct('_id'),
  ])

  const [posts, events, artworks] = await Promise.all([
    ConversePost.find({ authorId: { $in: following } })
      .populate('authorId', 'name role').sort({ createdAt: -1 }).limit(10).lean(),
    Event.find({
      $or: [{ collectiveId: { $in: followedCollectives } }, { spaceId: { $in: followedSpaces } }],
      date: { $gte: new Date() }, // only what's still to come
    }).populate('collectiveId', 'name').populate('spaceId', 'name').sort({ date: 1 }).limit(10).lean(),
    // Artworks by followed artists.
    Canverse.find({ artistId: { $in: following } })
      .populate('artistId', 'name').sort({ createdAt: -1 }).limit(10).lean(),
  ])

  // One chronological stream the dashboard can render top to bottom.
  const items = [
    ...posts.map((p) => ({ kind: 'post', at: p.createdAt, data: p })),
    ...events.map((e) => ({ kind: 'event', at: e.createdAt, data: e })),
    ...artworks.map((a) => ({ kind: 'artwork', at: a.createdAt, data: a })),
  ].sort((a, b) => new Date(b.at) - new Date(a.at))

  res.json({ items, followingCount: following.length })
}
