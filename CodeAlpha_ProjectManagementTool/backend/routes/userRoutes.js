import { Router } from 'express';
import { body } from 'express-validator';
import { searchUsers, getMe, updateMe, getUserById } from '../controllers/userController.js';
import { protect } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';

const router = Router();

router.use(protect);

router.get('/search', searchUsers);
router.get('/me', getMe);
router.put(
  '/me',
  [body('name').optional().trim().isLength({ min: 1, max: 60 }).withMessage('Invalid name')],
  validate,
  updateMe
);
router.get('/:id', getUserById);

export default router;
