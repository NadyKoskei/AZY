// src/controllers/marketplaceController.js
// FR-17..FR-19 / UC-13, UC-14 — the shared marketplace.
//
// Browsable by every role; only Artists may list (SRS 2.2). No payments —
// an enquiry is the end of the platform's involvement (SRS 2.3).

import MarketplaceListing from '../models/MarketplaceListing.js'
import { httpError } from '../middleware/errorHandler.js'
import { notifyOne } from '../utils/notify.js'

// POST /api/marketplace — Artist only
export async function createListing(req, res) {
  const listing = await MarketplaceListing.create({
    ...req.body,
    artistId: req.user.id,
  })
  res.status(201).json({ listing })
}

// GET /api/marketplace — auth
// FR-18: browse/search by keyword, category, and price.
export async function browseListings(req, res) {
  const { q, category, minPrice, maxPrice, sort } = req.query

  const filter = {}
  if (q) {
    // Search title OR description. $regex rather than $text so partial words
    // match while the user is still typing.
    filter.$or = [
      { title: { $regex: q, $options: 'i' } },
      { description: { $regex: q, $options: 'i' } },
    ]
  }
  if (category) filter.category = category

  // Only add the price filter if a bound was actually given, otherwise an empty
  // $gte/$lte object would match nothing.
  if (minPrice || maxPrice) {
    filter.price = {}
    if (minPrice) filter.price.$gte = Number(minPrice)
    if (maxPrice) filter.price.$lte = Number(maxPrice)
  }

  const sortMap = {
    'price-asc': { price: 1 },
    'price-desc': { price: -1 },
    newest: { createdAt: -1 },
  }

  const listings = await MarketplaceListing.find(filter)
    .populate('artistId', 'name role')
    .select('-enquiries') // enquiries are private to the artist — never in a browse list
    .sort(sortMap[sort] || sortMap.newest)
    .limit(60)
    .lean()

  res.json({
    listings: listings.map((l) => ({ ...l, isMine: String(l.artistId?._id) === req.user.id })),
  })
}

// GET /api/marketplace/:id — auth
export async function getListing(req, res) {
  const listing = await MarketplaceListing.findById(req.params.id)
    .populate('artistId', 'name role')
    .populate('enquiries.fromUserId', 'name')
    .lean()

  if (!listing) throw httpError(404, 'Listing not found.')

  const isMine = String(listing.artistId?._id) === req.user.id

  res.json({
    listing: {
      ...listing,
      isMine,
      // Buyers must not see other people's enquiries — strip them unless the
      // viewer is the artist (or an admin moderating the listing).
      enquiries: isMine || req.user.role === 'admin' ? listing.enquiries : undefined,
      enquiryCount: listing.enquiries?.length || 0,
    },
  })
}

// PUT /api/marketplace/:id — owner only
export async function updateListing(req, res) {
  const listing = await MarketplaceListing.findById(req.params.id)
  if (!listing) throw httpError(404, 'Listing not found.')
  if (String(listing.artistId) !== req.user.id) throw httpError(403, 'Not your listing.')

  for (const key of ['title', 'description', 'imageUrls', 'price', 'currency', 'category', 'status']) {
    if (req.body[key] !== undefined) listing[key] = req.body[key]
  }

  await listing.save()
  res.json({ listing })
}

// DELETE /api/marketplace/:id — owner or admin
export async function deleteListing(req, res) {
  const listing = await MarketplaceListing.findById(req.params.id)
  if (!listing) throw httpError(404, 'Listing not found.')
  if (String(listing.artistId) !== req.user.id && req.user.role !== 'admin') {
    throw httpError(403, 'Not your listing.')
  }

  await listing.deleteOne()
  res.json({ message: 'Listing deleted.' })
}

// POST /api/marketplace/:id/enquiry — any authenticated user (FR-19)
export async function submitEnquiry(req, res) {
  const listing = await MarketplaceListing.findById(req.params.id)
  if (!listing) throw httpError(404, 'Listing not found.')
  if (String(listing.artistId) === req.user.id) {
    throw httpError(400, 'You cannot enquire about your own listing.')
  }

  // Pushed into the embedded array — the enquiry lives inside the listing.
  listing.enquiries.push({
    fromUserId: req.user.id,
    message: req.body.message,
    contact: req.body.contact,
  })
  await listing.save()

  await notifyOne(listing.artistId, {
    message: `${req.user.name} enquired about "${listing.title}".`,
    type: 'enquiry',
    link: `/marketplace/${listing._id}`,
  })

  res.status(201).json({ message: 'Enquiry sent to the artist.' })
}

// GET /api/marketplace/mine/listings — Artist only
// Powers the "my listings + enquiries received" panel on the dashboard.
export async function myListings(req, res) {
  const listings = await MarketplaceListing.find({ artistId: req.user.id })
    .populate('enquiries.fromUserId', 'name')
    .sort({ createdAt: -1 })
    .lean()

  res.json({ listings })
}
