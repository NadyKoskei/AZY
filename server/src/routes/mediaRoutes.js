// src/routes/mediaRoutes.js — mounted at /api/media.
// The upload library behind a user's own profile.

import { Router } from 'express'
import multer from 'multer'
import { body, param } from 'express-validator'
import validate from '../middleware/validate.js'
import {
  uploadMedia, listMyMedia, updateMedia, deleteMedia, publishMedia, unpublishMedia,
} from '../controllers/mediaController.js'

const router = Router()

// --- The upload parser ----------------------------------------------------
// memoryStorage, not diskStorage: the file is on its way to Cloudinary, so
// writing it to this machine's disk first would only create temp files nobody
// cleans up. The whole file sits in RAM for the length of one request, which is
// why the size limit below matters — it is the real memory ceiling.
const upload = multer({
  storage: multer.memoryStorage(),
  limits: {
    fileSize: 50 * 1024 * 1024, // 50MB — comfortably a short phone video
    files: 1,
  },
  // Reject anything that is not a photo or a video before a single byte is
  // buffered. Without this, any file type at all would reach Cloudinary.
  fileFilter(req, file, cb) {
    const ok = file.mimetype.startsWith('image/') || file.mimetype.startsWith('video/')
    cb(ok ? null : new Error('Only photos and videos can be uploaded.'), ok)
  },
})

// POST /api/media — the file arrives as multipart/form-data under the key
// "file". express.json() cannot read multipart, which is exactly what multer
// is for; it also populates req.body with any text fields sent alongside.
router.post('/', upload.single('file'), uploadMedia)

// Your own library. There is deliberately no "list someone else's media"
// endpoint — unpublished uploads are private until you post them.
router.get('/mine', listMyMedia)

router.patch(
  '/:id',
  [
    param('id').isMongoId(),
    body('title').optional().trim().isLength({ max: 120 }).escape(),
    body('caption').optional().trim().isLength({ max: 400 }).escape(),
    validate,
  ],
  updateMedia
)

router.delete('/:id', [param('id').isMongoId(), validate], deleteMedia)

// --- Publishing -----------------------------------------------------------
// "Post it" — copies this media's URL into a Canverse, Portfolio or Converse
// document. Role rules are re-checked inside the controller per destination.
router.post(
  '/:id/publish',
  [
    param('id').isMongoId(),
    body('target').isIn(['canverse', 'portfolio', 'converse'])
      .withMessage('Choose where to post this.'),
    body('caption').optional().trim().isLength({ max: 400 }).escape(),
    body('content').optional().trim().isLength({ max: 800 }).escape(),
    body('title').optional().trim().isLength({ max: 120 }).escape(),
    body('description').optional().trim().isLength({ max: 800 }).escape(),
    body('medium').optional().trim().isLength({ max: 80 }).escape(),
    body('year').optional({ values: 'falsy' }).isInt({ min: 1900, max: 2100 }).toInt(),
    validate,
  ],
  publishMedia
)

// Take it back down again.
router.delete(
  '/:id/publish/:target',
  [
    param('id').isMongoId(),
    param('target').isIn(['canverse', 'portfolio', 'converse']),
    validate,
  ],
  unpublishMedia
)

export default router
