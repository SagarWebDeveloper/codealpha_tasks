import { Router } from 'express';
import { body } from 'express-validator';
import { createReview, deleteReview } from '../controllers/reviewController.js';
import { protect } from '../middleware/authMiddleware.js';
import validate from '../middleware/validate.js';

const router = Router();

router.post(
  '/',
  protect,
  [
    body('product').isMongoId().withMessage('Invalid product'),
    body('rating').isInt({ min: 1, max: 5 }).withMessage('Rating must be between 1 and 5'),
    body('comment')
      .trim()
      .notEmpty()
      .withMessage('Review comment is required')
      .isLength({ max: 1000 })
      .withMessage('Review cannot exceed 1000 characters'),
  ],
  validate,
  createReview
);

router.delete('/:id', protect, deleteReview);

export default router;
