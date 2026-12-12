import { Router } from 'express';
import { body } from 'express-validator';
import {
  getCart,
  addToCart,
  updateCartItem,
  removeCartItem,
  clearCart,
} from '../controllers/cartController.js';
import { protect } from '../middleware/authMiddleware.js';
import validate from '../middleware/validate.js';

const router = Router();

router.use(protect);

router.get('/', getCart);
router.delete('/', clearCart);
router.post(
  '/',
  [
    body('productId').isMongoId().withMessage('A valid product is required'),
    body('quantity').optional().isInt({ min: 1 }).withMessage('Quantity must be at least 1'),
  ],
  validate,
  addToCart
);
router.put(
  '/:productId',
  [body('quantity').isInt().withMessage('Quantity must be a number')],
  validate,
  updateCartItem
);
router.delete('/:productId', removeCartItem);

export default router;
