import { Router } from 'express';
import { body, param } from 'express-validator';
import {
  getStats,
  listUsers,
  toggleBanUser,
  deleteUser,
  listPosts,
  togglePostVisibility,
  deletePost,
  listReports,
  resolveReport,
} from '../controllers/adminController.js';
import { protect, requireAdmin } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';

const router = Router();

router.use(protect, requireAdmin);

router.get('/stats', getStats);

router.get('/users', listUsers);
router.patch('/users/:id/ban', param('id').isMongoId(), validate, toggleBanUser);
router.delete('/users/:id', param('id').isMongoId(), validate, deleteUser);

router.get('/posts', listPosts);
router.patch(
  '/posts/:id/visibility',
  param('id').isMongoId(),
  body('hidden').optional().isBoolean(),
  validate,
  togglePostVisibility,
);
router.delete('/posts/:id', param('id').isMongoId(), validate, deletePost);

router.get('/reports', listReports);
router.patch(
  '/reports/:id',
  param('id').isMongoId(),
  body('status').isIn(['open', 'resolved']),
  validate,
  resolveReport,
);

export default router;
