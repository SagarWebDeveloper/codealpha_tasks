import { Router } from 'express';
import { body } from 'express-validator';
import {
  getCategories,
  createCategory,
  updateCategory,
  deleteCategory,
} from '../controllers/categoryController.js';
import { protect, admin } from '../middleware/authMiddleware.js';
import validate from '../middleware/validate.js';

const router = Router();

const categoryValidators = [
  body('name').trim().notEmpty().withMessage('Category name is required').isLength({ max: 60 }),
];

router.get('/', getCategories);
router.post('/', protect, admin, categoryValidators, validate, createCategory);
router.put('/:id', protect, admin, updateCategory);
router.delete('/:id', protect, admin, deleteCategory);

export default router;
