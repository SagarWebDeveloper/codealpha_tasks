import { Router } from 'express';
import { body } from 'express-validator';
import {
  getDashboardStats,
  getUsers,
  updateUserRole,
  toggleUserActive,
  deleteUser,
} from '../controllers/adminController.js';
import { protect, admin } from '../middleware/authMiddleware.js';
import validate from '../middleware/validate.js';

const router = Router();

router.use(protect, admin);

router.get('/dashboard', getDashboardStats);
router.get('/users', getUsers);
router.put(
  '/users/:id/role',
  [body('role').isIn(['user', 'admin']).withMessage('Invalid role')],
  validate,
  updateUserRole
);
router.put('/users/:id/status', toggleUserActive);
router.delete('/users/:id', deleteUser);

export default router;
