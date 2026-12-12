import { Router } from 'express';
import { body } from 'express-validator';
import {
  createOrder,
  getMyOrders,
  getOrderById,
  getAllOrders,
  updateOrderStatus,
  cancelOrder,
} from '../controllers/orderController.js';
import { protect, admin } from '../middleware/authMiddleware.js';
import validate from '../middleware/validate.js';

const router = Router();

const createOrderValidators = [
  body('orderItems').isArray({ min: 1 }).withMessage('Your order must contain at least one item'),
  body('orderItems.*.product').isMongoId().withMessage('Invalid product in order'),
  body('orderItems.*.quantity').isInt({ min: 1 }).withMessage('Quantity must be at least 1'),
  body('shippingAddress.fullName').trim().notEmpty().withMessage('Full name is required'),
  body('shippingAddress.phone').trim().notEmpty().withMessage('Phone number is required'),
  body('shippingAddress.street').trim().notEmpty().withMessage('Street address is required'),
  body('shippingAddress.city').trim().notEmpty().withMessage('City is required'),
  body('shippingAddress.state').trim().notEmpty().withMessage('State is required'),
  body('shippingAddress.postalCode').trim().notEmpty().withMessage('Postal code is required'),
  body('shippingAddress.country').trim().notEmpty().withMessage('Country is required'),
  body('paymentMethod').optional().isIn(['COD', 'RAZORPAY']).withMessage('Invalid payment method'),
];

router.use(protect);

router.post('/', createOrderValidators, validate, createOrder);
router.get('/my-orders', getMyOrders);
router.get('/', admin, getAllOrders);
router.put('/:id/cancel', cancelOrder);
router.put(
  '/:id/status',
  admin,
  [body('status').notEmpty().withMessage('Order status is required')],
  validate,
  updateOrderStatus
);
router.get('/:id', getOrderById);

export default router;
