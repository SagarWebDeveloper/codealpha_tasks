import Report from '../models/Report.js';
import Post from '../models/Post.js';
import Comment from '../models/Comment.js';
import { ApiError } from '../utils/ApiError.js';
import { asyncHandler } from '../utils/asyncHandler.js';

export const createReport = asyncHandler(async (req, res) => {
  const { postId, commentId, reason, details = '' } = req.body;

  if (!postId && !commentId) throw ApiError.badRequest('Choose something to report');
  if (!['spam', 'harassment', 'hate', 'misinformation', 'nudity', 'other'].includes(reason)) {
    throw ApiError.badRequest('Invalid report reason');
  }

  if (postId) {
    const post = await Post.findById(postId).select('_id');
    if (!post) throw ApiError.notFound('Post not found');
  }
  if (commentId) {
    const comment = await Comment.findById(commentId).select('_id');
    if (!comment) throw ApiError.notFound('Comment not found');
  }

  const existing = await Report.findOne({
    reporter: req.user._id,
    status: 'open',
    ...(postId ? { post: postId } : { comment: commentId }),
  });
  if (existing) throw ApiError.conflict('You already reported this content');

  const report = await Report.create({
    reporter: req.user._id,
    post: postId || null,
    comment: commentId || null,
    reason,
    details,
  });

  res.status(201).json({ success: true, message: 'Report submitted. Thank you for keeping ConnectSphere safe.', report });
});
