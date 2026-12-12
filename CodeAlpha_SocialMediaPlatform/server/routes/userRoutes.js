import { Router } from 'express';
import { body, param, query as queryRule } from 'express-validator';
import {
  getProfile,
  updateProfile,
  getUserPosts,
  getFollowers,
  getFollowing,
  followUser,
  unfollowUser,
  searchUsers,
  suggestedUsers,
} from '../controllers/userController.js';
import { protect, optionalAuth } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';
import { profileImages } from '../middleware/upload.js';

const router = Router();

router.get('/search', optionalAuth, queryRule('q').optional().trim(), validate, searchUsers);
router.get('/suggested', protect, suggestedUsers);

router.put(
  '/profile',
  protect,
  profileImages,
  body('name').optional().trim().isLength({ min: 2, max: 60 }).withMessage('Name must be 2-60 characters'),
  body('bio').optional().trim().isLength({ max: 160 }).withMessage('Bio must be at most 160 characters'),
  body('location').optional().trim().isLength({ max: 80 }).withMessage('Location is too long'),
  body('website')
    .optional({ checkFalsy: true })
    .trim()
    .isURL({ require_protocol: true })
    .withMessage('Website must be a valid URL'),
  validate,
  updateProfile,
);

router.get('/:username', optionalAuth, getProfile);
router.get('/:username/posts', optionalAuth, getUserPosts);
router.get('/:username/followers', optionalAuth, getFollowers);
router.get('/:username/following', optionalAuth, getFollowing);

router.post('/:id/follow', protect, param('id').isMongoId(), validate, followUser);
router.delete('/:id/follow', protect, param('id').isMongoId(), validate, unfollowUser);

export default router;
