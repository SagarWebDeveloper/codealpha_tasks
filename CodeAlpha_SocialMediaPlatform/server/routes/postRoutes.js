import { Router } from 'express';
import { body, param, query as queryRule } from 'express-validator';
import {
  createPost,
  getFeed,
  getExplore,
  getTrending,
  getPost,
  updatePost,
  deletePost,
  likePost,
  unlikePost,
  bookmarkPost,
  unbookmarkPost,
  getBookmarks,
  searchPosts,
  getPostsByTag,
} from '../controllers/postController.js';
import { listComments, createComment } from '../controllers/commentController.js';
import { protect, optionalAuth } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';
import { postImages } from '../middleware/upload.js';
import { writeLimiter } from '../middleware/rateLimiters.js';

const router = Router();

router.get('/feed', protect, getFeed);
router.get('/explore', optionalAuth, getExplore);
router.get('/trending', optionalAuth, getTrending);
router.get('/search', optionalAuth, searchPosts);
router.get('/bookmarks', protect, getBookmarks);
router.get('/tag/:tag', optionalAuth, getPostsByTag);

router.post(
  '/',
  protect,
  writeLimiter,
  postImages,
  body('content').optional().trim().isLength({ max: 2200 }).withMessage('Post is too long'),
  validate,
  createPost,
);

router.get('/:id', optionalAuth, param('id').isMongoId(), validate, getPost);
router.put(
  '/:id',
  protect,
  postImages,
  param('id').isMongoId(),
  body('content').optional().trim().isLength({ max: 2200 }).withMessage('Post is too long'),
  validate,
  updatePost,
);
router.delete('/:id', protect, param('id').isMongoId(), validate, deletePost);

router.post('/:id/like', protect, param('id').isMongoId(), validate, likePost);
router.delete('/:id/like', protect, param('id').isMongoId(), validate, unlikePost);
router.post('/:id/bookmark', protect, param('id').isMongoId(), validate, bookmarkPost);
router.delete('/:id/bookmark', protect, param('id').isMongoId(), validate, unbookmarkPost);

router.get('/:id/comments', optionalAuth, param('id').isMongoId(), validate, listComments);
router.post(
  '/:id/comments',
  protect,
  writeLimiter,
  param('id').isMongoId(),
  body('content').trim().isLength({ min: 1, max: 1000 }).withMessage('Comment must be 1-1000 characters'),
  validate,
  createComment,
);

export default router;
