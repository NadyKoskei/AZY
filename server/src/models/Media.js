// src/models/Media.js
// Collection: media. The user's personal upload library.
//
// HOW THIS FITS THE REST OF THE APP:
// Uploading and publishing are deliberately two separate steps.
//   1. The user uploads a photo or video on their profile. The file goes to
//      Cloudinary, and one of these documents records where it landed. At this
//      point nobody else can see it — it is private to the uploader.
//   2. Later, the user chooses to post it. Only then does a Canverse /
//      Portfolio / Converse document get created carrying the same URL.
//
// That is why `postedTo` exists: it is the audit trail of where a piece of
// media has been published, so the profile can show "posted" vs "not yet
// posted", and so deleting the file can warn about what it would break.

import mongoose from 'mongoose'

// Where a piece of media has been published. One entry per destination, since
// the same photo may legitimately appear in a portfolio *and* in Converse.
const placementSchema = new mongoose.Schema(
  {
    // Which feature it was posted to.
    target: { type: String, enum: ['canverse', 'portfolio', 'converse'], required: true },
    // The _id of the document created in that collection, so the UI can link
    // straight to the published post.
    targetId: { type: mongoose.Schema.Types.ObjectId, required: true },
  },
  { _id: false, timestamps: { createdAt: true, updatedAt: false } }
)

const mediaSchema = new mongoose.Schema(
  {
    ownerId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },

    // --- What Cloudinary gave us back ------------------------------------
    // The https URL the browser loads. This is the only field that ever ends
    // up copied into a Canverse / Portfolio / Converse document.
    url: { type: String, required: true, trim: true },

    // Cloudinary's own identifier. Required to DELETE the asset later — the
    // URL alone is not enough.
    publicId: { type: String, required: true, trim: true },

    // Cloudinary stores images and videos in separate namespaces, and the
    // delete call has to say which. It also tells the frontend whether to
    // render an <img> or a <video>.
    resourceType: { type: String, enum: ['image', 'video'], required: true },

    format: { type: String, trim: true, default: '' },  // jpg, png, mp4, webm...
    bytes: { type: Number, default: 0 },
    width: { type: Number, default: 0 },
    height: { type: Number, default: 0 },
    duration: { type: Number, default: 0 },             // seconds; videos only

    // --- What the user typed ---------------------------------------------
    title: { type: String, trim: true, maxlength: 120, default: '' },
    caption: { type: String, trim: true, maxlength: 400, default: '' },

    // --- Publication state -------------------------------------------------
    postedTo: { type: [placementSchema], default: [] },
  },
  { timestamps: true }
)

// The library is always read as "my media, newest first", which is exactly
// this index.
mediaSchema.index({ ownerId: 1, createdAt: -1 })

export default mongoose.model('Media', mediaSchema)
