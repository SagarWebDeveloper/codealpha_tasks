import { Router } from 'express';
import { body } from 'express-validator';
import {
  getProducts,
  getProduct,
  getRelatedProducts,
  getFeaturedProducts,
  createProduct,
  updateProduct,
  deleteProduct,
  uploadProductImage,
} from '../controllers/productController.js';
import { getProductReviews } from '../controllers/reviewController.js';
import { protect, admin, optionalProtect } from '../middleware/authMiddleware.js';
import { upload } from '../middleware/upload.js';
import validate from '../middleware/validate.js';

const router = Router();

const createProductValidators = [
  body('name').trim().notEmpty().withMessage('Product name is required').isLength({ max: 200 }),
  body('description').trim().notEmpty().withMessage('Description is required'),
  body('price').isFloat({ min: 0 }).withMessage('Price must be a valid positive number'),
  body('stock').isInt({ min: 0 }).withMessage('Stock must be a non-negative integer'),
  body('category').isMongoId().withMessage('A valid category is required'),
  body('discountPrice').optional({ values: 'falsy' }).isFloat({ min: 0 }).withMessage('Discount price must be valid'),
  body('images').optional().isArray().withMessage('Images must be an array'),
];

const updateProductValidators = [
  body('name').optional().trim().isLength({ min: 1, max: 200 }).withMessage('Product name is invalid'),
  body('price').optional().isFloat({ min: 0 }).withMessage('Price must be a valid positive number'),
  body('stock').optional().isInt({ min: 0 }).withMessage('Stock must be a non-negative integer'),
  body('category').optional().isMongoId().withMessage('Invalid category id'),
  body('discountPrice').optional({ values: 'falsy' }).isFloat({ min: 0 }).withMessage('Discount price must be valid'),
  body('images').optional().isArray().withMessage('Images must be an array'),
];

router.get('/', optionalProtect, getProducts);
router.get('/featured', getFeaturedProducts);
router.post('/upload', protect, admin, upload.single('image'), uploadProductImage);
router.post('/', protect, admin, createProductValidators, validate, createProduct);
router.get('/:id/related', getRelatedProducts);
router.get('/:id/reviews', getProductReviews);
router.get('/:id', optionalProtect, getProduct);
router.put('/:id', protect, admin, updateProductValidators, validate, updateProduct);
router.delete('/:id', protect, admin, deleteProduct);

export default router;
