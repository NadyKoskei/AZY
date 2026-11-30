// src/routes/portfolioRoutes.js — mounted at /api/portfolios. FR-05.

import { Router } from 'express'
import { body, param } from 'express-validator'
import validate from '../middleware/validate.js'
import checkRole from '../middleware/checkRole.js'
import {
  createPortfolioItem, getPortfolio, updatePortfolioItem, deletePortfolioItem,
} from '../controllers/portfolioController.js'

const router = Router()

// Viewing is open to every role — portfolios are part of the shared platform.
router.get('/:userId', param('userId').isMongoId(), validate, getPortfolio)

// Creating is Artist-only (SRS 2.2). This is RBAC on the *action*, not the page:
// an Enthusiast can still see this artist's portfolio, just not add to it.
router.post(
  '/',
  checkRole('artist'),
  [
    body('title').trim().notEmpty().withMessage('Give the work a title.').isLength({ max: 120 }).escape(),
    body('description').optional().trim().isLength({ max: 800 }).escape(),
    body('mediaUrl').optional({ values: 'falsy' }).trim().isURL().withMessage('Enter a valid media URL.'),
    body('mediaType').optional().isIn(['image', 'video']),
    body('year').optional({ values: 'falsy' }).isInt({ min: 1900, max: 2100 }).toInt(),
    body('medium').optional().trim().isLength({ max: 80 }).escape(),
    validate,
  ],
  createPortfolioItem
)

router.put('/:id', checkRole('artist'), param('id').isMongoId(), validate, updatePortfolioItem)
router.delete('/:id', param('id').isMongoId(), validate, deletePortfolioItem)

export default router
