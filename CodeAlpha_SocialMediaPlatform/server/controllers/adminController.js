import User from '../models/User.js';
import Post from '../models/Post.js';
import Comment from '../models/Comment.js';
import Like from '../models/Like.js';
import Bookmark from '../models/Bookmark.js';
import Follow from '../models/Follow.js';
import Notification from '../models/Notification.js';
import Report from '../models/Report.js';
import Conversation from '../models/Conversation.js';
import Message from '../models/Message.js';
import { ApiError } from '../utils/ApiError.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { paginate } from '../utils/slug.js';
import { escapeRegex } from '../utils/serializers.js';
import { deleteAsset } from '../services/uploadService.js';
import { recalcPostCounters, recalcUserCounters } from '../services/counterService.js';

export const getStats = asyncHandler(async (_req, res) => {
  const since = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000);
  const [users, posts, comments, openReports, bannedUsers, newUsers, likes] = await Promise.all([
    User.countDocuments(),
    Post.countDocuments(),
    Comment.countDocuments(),
    Report.countDocuments({ status: 'open' }),
    User.countDocuments({ isBanned: true }),
    User.countDocuments({ createdAt: { $gte: since } }),
    Like.countDocuments(),
  ]);

  res.json({
    success: true,
    stats: { users, posts, comments, openReports, bannedUsers, newUsers, likes },
  });
});

export const listUsers = asyncHandler(async (req, res) => {
  const { page, limit, skip } = paginate(req.query.page, req.query.limit);
  const q = (req.query.q || '').trim();
  const query = q
    ? {
        $or: [
          { name: new RegExp(escapeRegex(q), 'i') },
          { username: new RegExp(escapeRegex(q), 'i') },
          { email: new RegExp(escapeRegex(q), 'i') },
        ],
      }
    : {};

  const [users, total] = await Promise.all([
    User.find(query)
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit)
      .select('name username email role avatar isBanned followersCount postsCount createdAt'),
    User.countDocuments(query),
  ]);

  res.json({ success: true, users, total, page, hasMore: skip + users.length < total });
});

export const toggleBanUser = asyncHandler(async (req, res) => {
  const user = await User.findById(req.params.id);
  if (!user) throw ApiError.notFound('User not found');
  if (String(user._id) === String(req.user._id)) {
    throw ApiError.badRequest('You cannot suspend your own account');
  }
  if (user.role === 'admin') throw ApiError.forbidden('You cannot suspend another admin');

  user.isBanned = !user.isBanned;
  await user.save({ validateBeforeSave: false });

  res.json({
    success: true,
    message: user.isBanned ? 'User suspended' : 'User reinstated',
    user,
  });
});

export const deleteUser = asyncHandler(async (req, res) => {
  const user = await User.findById(req.params.id);
  if (!user) throw ApiError.notFound('User not found');
  if (String(user._id) === String(req.user._id)) {
    throw ApiError.badRequest('You cannot delete your own account here');
  }
  if (user.role === 'admin') throw ApiError.forbidden('You cannot delete another admin');

  const userId = user._id;
  const posts = await Post.find({ author: userId }).select('_id media').lean();
  const postIds = posts.map((post) => post._id);
  const liked = await Like.find({ user: userId }).select('post').lean();
  const bookmarked = await Bookmark.find({ user: userId }).select('post').lean();
  const userComments = await Comment.find({ author: userId }).select('post').lean();
  const follows = await Follow.find({
    $or: [{ follower: userId }, { following: userId }],
  })
    .select('follower following')
    .lean();
  const conversations = await Conversation.find({ participants: userId }).select('_id').lean();
  const conversationIds = conversations.map((conversation) => conversation._id);

  const affectedUsers = new Set();
  follows.forEach((follow) => {
    affectedUsers.add(String(follow.follower));
    affectedUsers.add(String(follow.following));
  });
  affectedUsers.delete(String(userId));

  const affectedPosts = new Set([
    ...liked.map((item) => String(item.post)),
    ...bookmarked.map((item) => String(item.post)),
    ...userComments.map((item) => String(item.post)),
  ]);
  postIds.forEach((id) => affectedPosts.delete(String(id)));

  await Promise.all(posts.flatMap((post) => post.media || []).map((media) => deleteAsset(media)));

  await Promise.all([
    Comment.deleteMany({ $or: [{ post: { $in: postIds } }, { author: userId }] }),
    Like.deleteMany({ $or: [{ user: userId }, { post: { $in: postIds } }] }),
    Bookmark.deleteMany({ $or: [{ user: userId }, { post: { $in: postIds } }] }),
    Follow.deleteMany({ $or: [{ follower: userId }, { following: userId }] }),
    Notification.deleteMany({
      $or: [{ recipient: userId }, { sender: userId }, { post: { $in: postIds } }],
    }),
    Report.deleteMany({ $or: [{ reporter: userId }, { post: { $in: postIds } }] }),
    Message.deleteMany({ conversation: { $in: conversationIds } }),
    Conversation.deleteMany({ _id: { $in: conversationIds } }),
    Post.deleteMany({ _id: { $in: postIds } }),
  ]);

  await user.deleteOne();
  await Promise.all([
    recalcPostCounters([...affectedPosts]),
    recalcUserCounters([...affectedUsers]),
  ]);

  res.json({ success: true, message: 'User and their content were removed' });
});

export const listPosts = asyncHandler(async (req, res) => {
  const { page, limit, skip } = paginate(req.query.page, req.query.limit);
  const q = (req.query.q || '').trim();
  const query = q ? { content: new RegExp(escapeRegex(q), 'i') } : {};

  const [posts, total] = await Promise.all([
    Post.find(query)
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit)
      .populate('author', 'name username avatar'),
    Post.countDocuments(query),
  ]);

  res.json({ success: true, posts, total, page, hasMore: skip + posts.length < total });
});

export const togglePostVisibility = asyncHandler(async (req, res) => {
  const post = await Post.findById(req.params.id);
  if (!post) throw ApiError.notFound('Post not found');

  post.isHidden = req.body.hidden !== undefined ? Boolean(req.body.hidden) : !post.isHidden;
  await post.save();

  res.json({
    success: true,
    message: post.isHidden ? 'Post hidden from feeds' : 'Post restored',
    post,
  });
});

export const deletePost = asyncHandler(async (req, res) => {
  const post = await Post.findById(req.params.id);
  if (!post) throw ApiError.notFound('Post not found');

  await Promise.all((post.media || []).map((media) => deleteAsset(media)));
  const comments = await Comment.find({ post: post._id }).select('_id').lean();

  await Promise.all([
    Comment.deleteMany({ post: post._id }),
    Like.deleteMany({ post: post._id }),
    Bookmark.deleteMany({ post: post._id }),
    Notification.deleteMany({
      $or: [{ post: post._id }, { comment: { $in: comments.map((c) => c._id) } }],
    }),
    Report.deleteMany({ post: post._id }),
  ]);

  await post.deleteOne();
  await User.updateOne(
    { _id: post.author, postsCount: { $gt: 0 } },
    { $inc: { postsCount: -1 } },
  );

  res.json({ success: true, message: 'Post removed' });
});

export const listReports = asyncHandler(async (req, res) => {
  const { page, limit, skip } = paginate(req.query.page, req.query.limit);
  const status = req.query.status;
  const query = status === 'open' || status === 'resolved' ? { status } : {};

  const [reports, total, openCount] = await Promise.all([
    Report.find(query)
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit)
      .populate('reporter', 'name username avatar')
      .populate({
        path: 'post',
        select: 'content media createdAt',
        populate: { path: 'author', select: 'name username avatar' },
      })
      .populate({
        path: 'comment',
        select: 'content createdAt',
        populate: { path: 'author', select: 'name username avatar' },
      }),
    Report.countDocuments(query),
    Report.countDocuments({ status: 'open' }),
  ]);

  res.json({ success: true, reports, total, openCount, page, hasMore: skip + reports.length < total });
});

export const resolveReport = asyncHandler(async (req, res) => {
  const report = await Report.findById(req.params.id);
  if (!report) throw ApiError.notFound('Report not found');

  report.status = req.body.status === 'open' ? 'open' : 'resolved';
  await report.save();
  res.json({ success: true, message: 'Report updated', report });
});
