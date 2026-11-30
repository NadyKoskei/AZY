// src/models/Space.js
// Collection: spaces. FR-08 / FR-11, UC-07 / UC-09 — a physical creative venue.

import mongoose from 'mongoose'

const spaceSchema = new mongoose.Schema(
  {
    ownerId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },

    name: { type: String, required: true, trim: true, maxlength: 120 },
    description: { type: String, trim: true, maxlength: 800, default: '' },
    address: { type: String, trim: true, maxlength: 200, default: '' },
    spaceType: { type: String, trim: true, maxlength: 60, default: 'Studio' }, // Gallery, Studio, Workshop...

    // --- Geolocation (FR-11) ------------------------------------------------
    // MongoDB's GeoJSON format. NOTE THE ORDER: [longitude, latitude].
    // That is the opposite of what Google Maps shows you and the single most
    // common bug here. Leaflet also wants [lat, lng], so the frontend flips it.
    coordinates: {
      type: {
        type: String,
        enum: ['Point'],
        default: 'Point',
      },
      coordinates: {
        type: [Number], // [lng, lat]
        required: true,
        validate: {
          validator: (v) =>
            v.length === 2 && v[0] >= -180 && v[0] <= 180 && v[1] >= -90 && v[1] <= 90,
          message: 'Coordinates must be [longitude, latitude] within valid ranges.',
        },
      },
    },

    contactInfo: {
      phone: { type: String, trim: true, maxlength: 30, default: '' },
      email: { type: String, trim: true, lowercase: true, default: '' },
    },

    // Cloudinary URL of the venue photo, shown on the card and in the
    // map popup.
    imageUrl: { type: String, trim: true, default: '' },

    // FR-10: notified when this space posts an event.
    followers: [{ type: mongoose.Schema.Types.ObjectId, ref: 'User' }],
  },
  { timestamps: true }
)

// A 2dsphere index is what makes GET /api/spaces/nearby possible. Without it
// MongoDB refuses $near queries outright. Mongoose creates it on boot; you can
// confirm it in Atlas under Collections -> spaces -> Indexes.
spaceSchema.index({ coordinates: '2dsphere' })

spaceSchema.index({ name: 'text', description: 'text', address: 'text' })

export default mongoose.model('Space', spaceSchema)
