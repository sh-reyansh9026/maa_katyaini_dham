import express from 'express'
import { asyncHandler } from '../../utils/asyncHandler.js'
import { authenticate } from '../../middlewares/auth.js'
import { requireAdmin } from '../../middlewares/auth.js'
import { validate } from '../../middlewares/validate.js'
import { deleteImageSchema } from './validation.js'
import {
  deleteImageController,
  generateUploadSignatureController,
} from './controller.js'

const router = express.Router()

// DELETE /api/uploads - Delete image from Cloudinary (admin only)
router.delete('/', authenticate, requireAdmin, validate(deleteImageSchema), asyncHandler(deleteImageController))

// GET /api/uploads/signature - Generate upload signature (admin only)
router.get('/signature', authenticate, requireAdmin, asyncHandler(generateUploadSignatureController))

export default router
