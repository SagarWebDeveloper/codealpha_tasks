import { Router } from 'express';
import { body, param } from 'express-validator';
import {
  register,
  login,
  logout,
  getMe,
  changePassword,
  forgotPassword,
  resetPassword,
  verifyEmail,
  resendVerification,
} from '../controllers/authController.js';
import { protect } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';
import { authLimiter } from '../middleware/rateLimiters.js';

const router = Router();

const passwordRule = body('password')
  .isLength({ min: 8, max: 72 })
  .withMessage('Password must be between 8 and 72 characters')
  .matches(/^(?=.*[A-Za-z])(?=.*\d).+$/)
  .withMessage('Password must contain at least one letter and one number');

router.post(
  '/register',
  authLimiter,
  body('name').trim().isLength({ min: 2, max: 60 }).withMessage('Name must be 2-60 characters'),
  body('username')
    .trim()
    .matches(/^[a-zA-Z0-9_.]{3,30}$/)
    .withMessage('Username must be 3-30 characters (letters, numbers, dots, underscores)'),
  body('email').trim().isEmail().withMessage('Enter a valid email').normalizeEmail(),
  passwordRule,
  validate,
  register,
);

router.post(
  '/login',
  authLimiter,
  body('identifier').trim().notEmpty().withMessage('Email or username is required'),
  body('password').notEmpty().withMessage('Password is required'),
  validate,
  login,
);

router.post('/logout', logout);
router.get('/me', protect, getMe);

router.put(
  '/change-password',
  protect,
  authLimiter,
  body('currentPassword').notEmpty().withMessage('Current password is required'),
  body('newPassword')
    .isLength({ min: 8, max: 72 })
    .withMessage('New password must be between 8 and 72 characters')
    .matches(/^(?=.*[A-Za-z])(?=.*\d).+$/)
    .withMessage('New password must contain at least one letter and one number'),
  validate,
  changePassword,
);

router.post(
  '/forgot-password',
  authLimiter,
  body('email').trim().isEmail().withMessage('Enter a valid email').normalizeEmail(),
  validate,
  forgotPassword,
);

router.post(
  '/reset-password/:token',
  authLimiter,
  body('password').isLength({ min: 8, max: 72 }).withMessage('Password must be 8-72 characters'),
  param('token').isLength({ min: 20 }).withMessage('Invalid reset token'),
  validate,
  resetPassword,
);

router.get('/verify-email/:token', param('token').isLength({ min: 20 }), validate, verifyEmail);
router.post('/resend-verification', protect, resendVerification);

export default router;
