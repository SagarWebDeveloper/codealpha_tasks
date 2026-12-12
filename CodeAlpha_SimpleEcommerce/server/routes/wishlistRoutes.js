import { Router } from 'express';
import { body } from 'express-validator';
import {
  getWishlist,
  addToWishlist,
  removeFromWishlist,
} from '../controllers/wishlistController.js';
import { protect } from '../middleware/authMiddleware.js';
import validate from '../middleware/validate.js';

const router = Router();

router.use(protect);

router.get('/', getWishlist);
router.post(
  '/',
  [body('productId').isMongoId().withMessage('A valid product is required')],
  validate,
  addToWishlist
);
router.delete('/:productId', removeFromWishlist);

export default router;
