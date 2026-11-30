// src/models/Event.js
// Collection: events. FR-09 / UC-08.
//
// Events are created BY a collective or a space but published TO the one shared
// /events page everybody sees (SRS 2.2). creatorType records which kind of
// entity is behind it so the frontend can badge and link it correctly.

import mongoose from 'mongoose'

const eventSchema = new mongoose.Schema(
  {
    // The user account that pressed "publish" — used for the ownership check
    // when editing or deleting.
    creatorId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },

    creatorType: { type: String, enum: ['collective', 'space'], required: true },

    // Exactly one of these is set, matching creatorType. The event is "tied to
    // their specific collective/space" per SRS 2.2.
    collectiveId: { type: mongoose.Schema.Types.ObjectId, ref: 'Collective' },
    spaceId: { type: mongoose.Schema.Types.ObjectId, ref: 'Space' },

    title: { type: String, required: true, trim: true, maxlength: 140 },
    description: { type: String, trim: true, maxlength: 1200, default: '' },

    // Indexed because the events feed always sorts/filters by date.
    date: { type: Date, required: true, index: true },
    location: { type: String, trim: true, maxlength: 200, default: '' },

    // Cloudinary URL of the event poster, chosen from the creator's
    // upload library. Optional.
    imageUrl: { type: String, trim: true, default: '' },

    // Optional URL where people can get tickets for this event.
    ticketUrl: { type: String, trim: true, default: '' },
  },
  { timestamps: true }
)

eventSchema.index({ title: 'text', description: 'text' })

export default mongoose.model('Event', eventSchema)
