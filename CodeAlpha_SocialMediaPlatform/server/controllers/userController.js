import User from '../models/User.js';
import Post from '../models/Post.js';
import Follow from '../models/Follow.js';
import { ApiError } from '../utils/ApiError.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { paginate, normalizeUsername } from '../utils/slug.js';
import { decoratePosts, decorateUsers, escapeRegex } from '../utils/serializers.js';
import { createNotification } from '../services/notificationService.js';
import { uploadBuffer, deleteAsset } from '../services/uploadService.js';

const findUserByUsername = async (username) => {
  const user = await User.findOne({ username: normalizeUsername(username) });
  if (!user) throw ApiError.notFound('User not found');
  return user;
};

export const getProfile = asyncHandler(async (req, res) => {
  const user = await findUserByUsername(req.params.username);
  const viewerId = req.user?._id;

  const [isFollowing, isFollowedBy] = await Promise.all([
    viewerId ? Follow.exists({ follower: viewerId, following: user._id }) : false,
    viewerId ? Follow.exists({ follower: user._id, following: viewerId }) : false,
  ]);

  res.json({
    success: true,
    user,
    isFollowing: Boolean(isFollowing),
    isFollowedBy: Boolean(isFollowedBy),
    isMe: Boolean(viewerId && String(viewerId) === String(user._id)),
  });
});

export const updateProfile = asyncHandler(async (req, res) => {
  const user = req.user;
  const { name, bio, location, website } = req.body;

  if (name !== undefined) user.name = name;
  if (bio !== undefined) user.bio = bio;
  if (location !== undefined) user.location = location;
  if (website !== undefined) {
    if (website && !/^https?:\/\/.+\..+/i.test(website)) {
      throw ApiError.badRequest('Website must be a valid URL starting with http:// or https://');
    }
    user.website = website;
  }

  const avatarFile = req.files?.avatar?.[0];
  const coverFile = req.files?.cover?.[0];

  if (avatarFile) {
    const uploaded = await uploadBuffer(avatarFile, { folder: 'avatars' });
    if (user.avatar?.publicId || user.avatar?.url) await deleteAsset(user.avatar);
    user.avatar = uploaded;
  }
  if (coverFile) {
    const uploaded = await uploadBuffer(coverFile, { folder: 'covers' });
    if (user.cover?.publicId || user.cover?.url) await deleteAsset(user.cover);
    user.cover = uploaded;
  }

  await user.save();
  res.json({ success: true, message: 'Profile updated', user });
});

export const getUserPosts = asyncHandler(async (req, res) => {
  const user = await findUserByUsername(req.params.username);
  const { page, limit, skip } = paginate(req.query.page, req.query.limit);

  const [posts, total] = await Promise.all([
    Post.find({ author: user._id, isHidden: false })
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit + 1)
      .populate('author', 'name username avatar'),
    Post.countDocuments({ author: user._id, isHidden: false }),
  ]);

  const hasMore = posts.length > limit;
  const sliced = hasMore ? posts.slice(0, limit) : posts;
  const decorated = await decoratePosts(sliced, req.user?._id);

  res.json({ success: true, posts: decorated, page, hasMore, total });
});

export const getFollowers = asyncHandler(async (req, res) => {
  const user = await findUserByUsername(req.params.username);
  const { page, limit, skip } = paginate(req.query.page, req.query.limit);

  const follows = await Follow.find({ following: user._id })
    .sort({ createdAt: -1 })
    .skip(skip)
    .limit(limit + 1)
    .populate('follower', 'name username avatar bio followersCount isBanned');

  const hasMore = follows.length > limit;
  const sliced = hasMore ? follows.slice(0, limit) : follows;
  const users = sliced.map((item) => item.follower).filter((u) => u && !u.isBanned);
  const decorated = await decorateUsers(users, req.user?._id);

  res.json({ success: true, users: decorated, page, hasMore });
});

export const getFollowing = asyncHandler(async (req, res) => {
  const user = await findUserByUsername(req.params.username);
  const { page, limit, skip } = paginate(req.query.page, req.query.limit);

  const follows = await Follow.find({ follower: user._id })
    .sort({ createdAt: -1 })
    .skip(skip)
    .limit(limit + 1)
    .populate('following', 'name username avatar bio followersCount isBanned');

  const hasMore = follows.length > limit;
  const sliced = hasMore ? follows.slice(0, limit) : follows;
  const users = sliced.map((item) => item.following).filter((u) => u && !u.isBanned);
  const decorated = await decorateUsers(users, req.user?._id);

  res.json({ success: true, users: decorated, page, hasMore });
});

export const followUser = asyncHandler(async (req, res) => {
  const targetId = req.params.id;
  if (String(targetId) === String(req.user._id)) {
    throw ApiError.badRequest('You cannot follow yourself');
  }

  const target = await User.findById(targetId);
  if (!target || target.isBanned) throw ApiError.notFound('User not found');

  const existing = await Follow.findOne({ follower: req.user._id, following: target._id });
  if (!existing) {
    await Follow.create({ follower: req.user._id, following: target._id });
    await Promise.all([
      User.updateOne({ _id: target._id }, { $inc: { followersCount: 1 } }),
      User.updateOne({ _id: req.user._id }, { $inc: { followingCount: 1 } }),
    ]);
    await createNotification({
      recipient: target._id,
      sender: req.user._id,
      type: 'follow',
    });
  }

  const fresh = await User.findById(target._id).select('followersCount');
  res.json({ success: true, following: true, followersCount: fresh.followersCount });
});

export const unfollowUser = asyncHandler(async (req, res) => {
  const targetId = req.params.id;
  if (String(targetId) === String(req.user._id)) {
    throw ApiError.badRequest('You cannot unfollow yourself');
  }

  const target = await User.findById(targetId);
  if (!target) throw ApiError.notFound('User not found');

  const removed = await Follow.findOneAndDelete({
    follower: req.user._id,
    following: target._id,
  });

  if (removed) {
    await Promise.all([
      User.updateOne(
        { _id: target._id, followersCount: { $gt: 0 } },
        { $inc: { followersCount: -1 } },
      ),
      User.updateOne(
        { _id: req.user._id, followingCount: { $gt: 0 } },
        { $inc: { followingCount: -1 } },
      ),
    ]);
  }

  const fresh = await User.findById(target._id).select('followersCount');
  res.json({ success: true, following: false, followersCount: fresh.followersCount });
});

export const searchUsers = asyncHandler(async (req, res) => {
  const q = (req.query.q || '').trim();
  const limit = Math.min(20, Math.max(1, Number(req.query.limit) || 10));
  if (!q) return res.json({ success: true, users: [] });

  const regex = new RegExp(escapeRegex(q), 'i');
  const users = await User.find({
    isBanned: false,
    $or: [{ username: regex }, { name: regex }],
  })
    .sort({ followersCount: -1, createdAt: -1 })
    .limit(limit)
    .select('name username avatar bio followersCount');

  const decorated = await decorateUsers(users, req.user?._id);
  const filtered = decorated.filter((user) => !user.isMe);
  res.json({ success: true, users: filtered });
});

export const suggestedUsers = asyncHandler(async (req, res) => {
  const limit = Math.min(20, Math.max(1, Number(req.query.limit) || 5));
  const following = await Follow.find({ follower: req.user._id }).select('following').lean();
  const excluded = [req.user._id, ...following.map((item) => item.following)];

  const users = await User.find({ _id: { $nin: excluded }, isBanned: false })
    .sort({ followersCount: -1, createdAt: -1 })
    .limit(limit)
    .select('name username avatar bio followersCount');

  res.json({ success: true, users: await decorateUsers(users, req.user._id) });
});
