// src/config/cloudinary.js
// Single place where the app talks to Cloudinary.
//
// WHY CLOUDINARY EXISTS IN THIS PROJECT:
// MongoDB documents are capped at 16MB and are not a sensible place to keep
// binary media — a single phone video would blow past the whole Atlas free
// tier. So the file itself is stored by Cloudinary and MongoDB only ever holds
// the resulting URL. That split is what makes a video actually *playable* in
// the browser: Cloudinary serves it over a CDN with range requests, which is
// what an HTML <video> element needs to seek and stream.
//
// Nothing in the browser ever sees these credentials. The file is posted to our
// own Express route first, and this server is what talks to Cloudinary.

import { v2 as cloudinary } from 'cloudinary'

const { CLOUDINARY_CLOUD_NAME, CLOUDINARY_API_KEY, CLOUDINARY_API_SECRET } = process.env

// Fail at boot rather than on the first upload. A missing key here surfaces as
// a confusing 401 from Cloudinary halfway through a user's upload otherwise.
if (!CLOUDINARY_CLOUD_NAME || !CLOUDINARY_API_KEY || !CLOUDINARY_API_SECRET) {
  throw new Error(
    'Cloudinary is not configured. Set CLOUDINARY_CLOUD_NAME, CLOUDINARY_API_KEY ' +
    'and CLOUDINARY_API_SECRET in server/.env'
  )
}

cloudinary.config({
  cloud_name: CLOUDINARY_CLOUD_NAME,
  api_key: CLOUDINARY_API_KEY,
  api_secret: CLOUDINARY_API_SECRET,
  secure: true, // always return https:// URLs, never http://
})

// Everything AZY uploads lives under one folder so the Cloudinary media library
// stays tidy and is easy to clear out between test rounds.
export const MEDIA_FOLDER = process.env.CLOUDINARY_FOLDER || 'azy'

/**
 * Uploads a file buffer to Cloudinary.
 *
 * multer hands us the file in memory as a Buffer (see mediaController), and
 * Cloudinary's upload_stream wants a stream — so we write the buffer into the
 * stream it gives us and wrap the callback in a Promise so controllers can
 * `await` it like any other async call.
 *
 * @param {Buffer} buffer    raw file bytes from multer
 * @param {object} options
 * @param {string} options.folder        sub-folder, e.g. `azy/<userId>`
 * @param {'image'|'video'} options.resourceType
 */
export function uploadBuffer(buffer, { folder, resourceType }) {
  return new Promise((resolve, reject) => {
    const stream = cloudinary.uploader.upload_stream(
      {
        folder,
        resource_type: resourceType,
        // Let Cloudinary pick the best format and compression for whoever is
        // viewing — a modern browser gets WebP/AV1, an old one gets JPEG/H.264.
        // This is the single biggest win for load time and costs nothing.
        quality: 'auto',
        fetch_format: 'auto',
      },
      (error, result) => (error ? reject(error) : resolve(result))
    )
    stream.end(buffer)
  })
}

/**
 * Deletes an asset. Called when a user removes something from their media
 * library, so we are not paying to store files nobody can reach any more.
 *
 * `resource_type` must match what it was uploaded as — Cloudinary keeps images
 * and videos in separate namespaces, and deleting a video as an image silently
 * does nothing.
 */
export async function destroyAsset(publicId, resourceType = 'image') {
  if (!publicId) return
  await cloudinary.uploader.destroy(publicId, { resource_type: resourceType })
}

export default cloudinary
