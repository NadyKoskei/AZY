// src/routes/converseRoutes.js — mounted at /api/converse. FR-15.
//
// Note the complete absence of checkRole in this file. Converse is the one
// space where every role — Artist, Collective, Space, Enthusiast, Admin —
// has identical rights (SRS 2.2 / FR-15).

import { Router } from 'express'
import { body, param, query } from 'express-validator'
import validate from '../middleware/validate.js'
import {
  createPost, listPosts, replyToPost, toggleLike, flagPost, deletePost,
} from '../controllers/converseController.js'

const router = Router()

router.get(
  '/',
  [query('page').optional().isInt({ min: 1 }), query('limit').optional().isInt({ min: 1, max: 50 }), validate],
  listPosts
)

router.post(
  '/',
  [
    body('content').trim().notEmpty().withMessage('Write something first.').isLength({ max: 800 }).escape(),
    body('imageUrl').optional({ values: 'falsy' }).trim().isURL(),
    body('mediaType').optional().isIn(['image', 'video']),
    validate,
  ],
  createPost
)

router.post(
  '/:id/reply',
  [
    param('id').isMongoId(),
    body('content').trim().notEmpty().withMessage('Write a reply.').isLength({ max: 500 }).escape(),
    validate,
  ],
  replyToPost
)

router.post('/:id/like', param('id').isMongoId(), validate, toggleLike)
router.post('/:id/flag', param('id').isMongoId(), validate, flagPost)

// Author or admin — the ownership check is in the controller.
router.delete('/:id', param('id').isMongoId(), validate, deletePost)

export default router
