// src/routes/canverseRoutes.js — mounted at /api/canverses. FR-16.

import { Router } from 'express'
import { body, param, query } from 'express-validator'
import validate from '../middleware/validate.js'
import checkRole from '../middleware/checkRole.js'
import {
  shareArtwork, listArtworks, toggleLike, deleteArtwork,
} from '../controllers/canverseController.js'

const router = Router()

// Browsing the gallery: open to every role (UC-12).
router.get('/', [query('page').optional().isInt({ min: 1 }), validate], listArtworks)

// Posting to it: Artist only (FR-16 — "artwork images shared by Artist users").
router.post(
  '/',
  checkRole('artist'),
  [
    body('imageUrl').trim().isURL().withMessage('An image or video URL is required.'),
    body('mediaType').optional().isIn(['image', 'video']),
    body('caption').optional().trim().isLength({ max: 400 }).escape(),
    validate,
  ],
  shareArtwork
)

// Liking is open to all roles — it's engagement, not authorship.
router.post('/:id/like', param('id').isMongoId(), validate, toggleLike)
router.delete('/:id', param('id').isMongoId(), validate, deleteArtwork)

export default router
