// src/routes/marketplaceRoutes.js — mounted at /api/marketplace. FR-17..FR-19.

import { Router } from 'express'
import { body, param, query } from 'express-validator'
import validate from '../middleware/validate.js'
import checkRole from '../middleware/checkRole.js'
import {
  createListing, browseListings, getListing, updateListing,
  deleteListing, submitEnquiry, myListings,
} from '../controllers/marketplaceController.js'

const router = Router()

const CATEGORIES = ['Painting', 'Photography', 'Sculpture', 'Digital', 'Print', 'Craft', 'Other']

// FR-18: browsing and filtering is open to every authenticated role.
router.get(
  '/',
  [
    query('category').optional().isIn(CATEGORIES),
    query('minPrice').optional().isFloat({ min: 0 }),
    query('maxPrice').optional().isFloat({ min: 0 }),
    query('sort').optional().isIn(['newest', 'price-asc', 'price-desc']),
    validate,
  ],
  browseListings
)

// Before '/:id' so "mine" isn't parsed as an ObjectId.
router.get('/mine/listings', checkRole('artist'), myListings)

router.get('/:id', param('id').isMongoId(), validate, getListing)

// FR-17: only Artists may list work for sale.
router.post(
  '/',
  checkRole('artist'),
  [
    body('title').trim().notEmpty().withMessage('Give the piece a title.').isLength({ max: 140 }).escape(),
    body('description').optional().trim().isLength({ max: 1200 }).escape(),
    body('price').isFloat({ min: 0 }).withMessage('Enter a price.').toFloat(),
    body('currency').optional().isIn(['KES', 'USD']),
    body('category').optional().isIn(CATEGORIES),
    // Each entry in the array must be a URL; the array itself may be empty.
    body('imageUrls').optional().isArray({ max: 6 }),
    body('imageUrls.*').optional({ values: 'falsy' }).trim().isURL().withMessage('Image links must be valid URLs.'),
    validate,
  ],
  createListing
)

router.put('/:id', checkRole('artist'), param('id').isMongoId(), validate, updateListing)
router.delete('/:id', param('id').isMongoId(), validate, deleteListing)

// FR-19: ANY authenticated user can contact the artist — no role gate.
router.post(
  '/:id/enquiry',
  [
    param('id').isMongoId(),
    body('message').trim().notEmpty().withMessage('Write a message.').isLength({ max: 600 }).escape(),
    body('contact').optional().trim().isLength({ max: 120 }).escape(),
    validate,
  ],
  submitEnquiry
)

export default router
