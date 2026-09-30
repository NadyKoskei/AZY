// src/models/MarketplaceListing.js
// Collection: marketplacelistings. FR-17..FR-19, UC-13 / UC-14.
//
// SCOPE REMINDER (SRS 2.3): there is no payment processing. A listing only
// facilitates discovery and contact — money changes hands off-platform. That is
// why there is no order/transaction model anywhere in this project.

import mongoose from 'mongoose'

// Enquiries are EMBEDDED in the listing (Architecture 4). An enquiry is
// meaningless without its listing and is only ever read by the listing's owner,
// so keeping them inline avoids a join on the artist's dashboard.
const enquirySchema = new mongoose.Schema(
  {
    fromUserId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    message: { type: String, required: true, trim: true, maxlength: 600 },
    // Contact details the buyer chooses to share, since there's no DM system.
    contact: { type: String, trim: true, maxlength: 120, default: '' },
  },
  { timestamps: true }
)

const listingSchema = new mongoose.Schema(
  {
    // Only Artist accounts reach this — checkRole('artist') on the POST route.
    artistId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },

    title: { type: String, required: true, trim: true, maxlength: 140 },
    description: { type: String, trim: true, maxlength: 1200, default: '' },

    // IMAGE PLACEHOLDER: array of pasted image URLs; the first is the cover.
    imageUrls: { type: [String], default: [] },

    price: { type: Number, required: true, min: 0 },
    currency: { type: String, default: 'KES', enum: ['KES', 'USD'] }, // SRS 2.3: Kenya-scoped

    // Indexed because FR-18 filters browsing by category.
    category: {
      type: String,
      default: 'Other',
      enum: ['Painting', 'Photography', 'Sculpture', 'Digital', 'Print', 'Craft', 'Other'],
      index: true,
    },

    // "sold"/"reserved" are set manually by the artist — the platform can't
    // know about an off-platform sale.
    status: { type: String, enum: ['available', 'reserved', 'sold'], default: 'available' },

    enquiries: [enquirySchema],

    isFlagged: { type: Boolean, default: false }, // FR-12 moderation
  },
  { timestamps: true }
)

// Supports the two default browse orders: newest, and cheapest/priciest.
listingSchema.index({ createdAt: -1 })
listingSchema.index({ price: 1 })
listingSchema.index({ title: 'text', description: 'text' }) // FR-13 / FR-18 keyword search

export default mongoose.model('MarketplaceListing', listingSchema)
