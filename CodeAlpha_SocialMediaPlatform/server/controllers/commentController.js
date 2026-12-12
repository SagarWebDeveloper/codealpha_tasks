import Comment from '../models/Comment.js';
import Post from '../models/Post.js';
import Notification from '../models/Notification.js';
import { ApiError } from '../utils/ApiError.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { paginate } from '../utils/slug.js';
import { createNotification, notifyMentions } from '../services/notificationService.js';

export const listComments = asyncHandler(async (req, res) => {
  const post = await Post.findById(req.params.id).select('_id');
  if (!post) throw ApiError.notFound('Post not found');

  const { page, limit, skip } = paginate(req.query.page, req.query.limit);

  const comments = await Comment.find({ post: post._id })
    .sort({ createdAt: -1 })
    .skip(skip)
    .limit(limit + 1)
    .populate('author', 'name username avatar');

  const hasMore = comments.length > limit;
  const sliced = hasMore ? comments.slice(0, limit) : comments;

  res.json({ success: true, comments: sliced.reverse(), page, hasMore });
});

export const createComment = asyncHandler(async (req, res) => {
  const post = await Post.findById(req.params.id);
  if (!post || post.isHidden) throw ApiError.notFound('Post not found');

  const content = (req.body.content || '').trim();
  if (!content) throw ApiError.badRequest('Comment cannot be empty');

  const comment = await Comment.create({
    post: post._id,
    author: req.user._id,
    content,
  });

  await Post.updateOne({ _id: post._id }, { $inc: { commentCount: 1 } });

  await createNotification({
    recipient: post.author,
    sender: req.user._id,
    type: 'comment',
    post: post._id,
    comment: comment._id,
    message: content.slice(0, 120),
  });
  await notifyMentions({
    text: content,
    sender: req.user._id,
    post: post._id,
    comment: comment._id,
  });

  await comment.populate('author', 'name username avatar');
  const fresh = await Post.findById(post._id).select('commentCount');

  res.status(201).json({
    success: true,
    comment,
    commentCount: fresh.commentCount,
  });
});

export const deleteComment = asyncHandler(async (req, res) => {
  const comment = await Comment.findById(req.params.id);
  if (!comment) throw ApiError.notFound('Comment not found');

  const post = await Post.findById(comment.post).select('author');
  const isCommentAuthor = String(comment.author) === String(req.user._id);
  const isPostOwner = post && String(post.author) === String(req.user._id);
  const isAdmin = req.user.role === 'admin';

  if (!isCommentAuthor && !isPostOwner && !isAdmin) {
    throw ApiError.forbidden('You cannot delete this comment');
  }

  await comment.deleteOne();
  await Promise.all([
    Post.updateOne({ _id: comment.post, commentCount: { $gt: 0 } }, { $inc: { commentCount: -1 } }),
    Notification.deleteMany({ comment: comment._id }),
  ]);

  const fresh = await Post.findById(comment.post).select('commentCount');
  res.json({ success: true, message: 'Comment deleted', commentCount: fresh?.commentCount ?? 0 });
});
