import Post from '../models/Post.js';
import User from '../models/User.js';
import Comment from '../models/Comment.js';
import Like from '../models/Like.js';
import Bookmark from '../models/Bookmark.js';
import Follow from '../models/Follow.js';
import Notification from '../models/Notification.js';
import Report from '../models/Report.js';
import { ApiError } from '../utils/ApiError.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { paginate, extractHashtags, extractMentions } from '../utils/slug.js';
import { decoratePosts, escapeRegex } from '../utils/serializers.js';
import { createNotification, notifyMentions } from '../services/notificationService.js';
import { uploadBuffer, deleteAsset } from '../services/uploadService.js';

const AUTHOR_FIELDS = 'name username avatar';

const findPost = async (id) => {
  const post = await Post.findById(id).populate('author', AUTHOR_FIELDS);
  if (!post) throw ApiError.notFound('Post not found');
  return post;
};

const resolveMentions = async (content) => {
  const usernames = extractMentions(content);
  if (!usernames.length) return [];
  const users = await User.find({ username: { $in: usernames } }).select('_id');
  return users.map((user) => user._id);
};

export const createPost = asyncHandler(async (req, res) => {
  const content = (req.body.content || '').trim();
  const files = req.files || [];

  if (!content && !files.length) {
    throw ApiError.badRequest('Add some text or an image to share your post');
  }
  if (content.length > 2200) {
    throw ApiError.badRequest('Post content must be at most 2200 characters');
  }

  const media = [];
  for (const file of files.slice(0, 4)) {
    const uploaded = await uploadBuffer(file, { folder: 'posts' });
    media.push({ ...uploaded, type: 'image' });
  }

  const tags = extractHashtags(content);
  const mentionIds = await resolveMentions(content);

  const post = await Post.create({
    author: req.user._id,
    content,
    media,
    tags,
    mentions: mentionIds,
  });

  await User.updateOne({ _id: req.user._id }, { $inc: { postsCount: 1 } });
  await notifyMentions({ text: content, sender: req.user._id, post: post._id });

  await post.populate('author', AUTHOR_FIELDS);
  const [decorated] = await decoratePosts([post], req.user._id);

  res.status(201).json({ success: true, message: 'Post shared', post: decorated });
});

export const getFeed = asyncHandler(async (req, res) => {
  const { page, limit, skip } = paginate(req.query.page, req.query.limit);
  const follows = await Follow.find({ follower: req.user._id }).select('following').lean();
  const authorIds = [req.user._id, ...follows.map((item) => item.following)];

  const posts = await Post.find({ author: { $in: authorIds }, isHidden: false })
    .sort({ createdAt: -1 })
    .skip(skip)
    .limit(limit + 1)
    .populate('author', AUTHOR_FIELDS);

  const hasMore = posts.length > limit;
  const sliced = hasMore ? posts.slice(0, limit) : posts;
  const decorated = await decoratePosts(sliced, req.user._id);

  res.json({ success: true, posts: decorated, page, hasMore });
});

export const getExplore = asyncHandler(async (req, res) => {
  const { page, limit, skip } = paginate(req.query.page, req.query.limit);

  const posts = await Post.find({ isHidden: false })
    .sort({ createdAt: -1 })
    .skip(skip)
    .limit(limit + 1)
    .populate('author', AUTHOR_FIELDS);

  const hasMore = posts.length > limit;
  const sliced = hasMore ? posts.slice(0, limit) : posts;
  const decorated = await decoratePosts(sliced, req.user?._id);

  res.json({ success: true, posts: decorated, page, hasMore });
});

export const getTrending = asyncHandler(async (req, res) => {
  const limit = Math.min(20, Math.max(1, Number(req.query.limit) || 6));
  const since = new Date(Date.now() - 14 * 24 * 60 * 60 * 1000);

  const [recent, tagRows] = await Promise.all([
    Post.find({ isHidden: false, createdAt: { $gte: since } })
      .populate('author', AUTHOR_FIELDS)
      .limit(150),
    Post.aggregate([
      { $match: { isHidden: false, createdAt: { $gte: since }, tags: { $exists: true, $ne: [] } } },
      { $unwind: '$tags' },
      { $group: { _id: '$tags', count: { $sum: 1 } } },
      { $sort: { count: -1, _id: 1 } },
      { $limit: 10 },
    ]),
  ]);

  const scored = recent
    .map((post) => ({
      post,
      score: post.likeCount * 2 + post.commentCount * 3 + post.bookmarkCount * 2,
    }))
    .sort((a, b) => b.score - a.score || new Date(b.post.createdAt) - new Date(a.post.createdAt))
    .slice(0, limit)
    .map((item) => item.post);

  const posts = await decoratePosts(scored, req.user?._id);
  const tags = tagRows.map((row) => ({ tag: row._id, count: row.count }));

  res.json({ success: true, posts, tags });
});

export const getPost = asyncHandler(async (req, res) => {
  const post = await findPost(req.params.id);
  const isOwner = String(post.author?._id) === String(req.user?._id);
  const isAdmin = req.user?.role === 'admin';
  if (post.isHidden && !isOwner && !isAdmin) throw ApiError.notFound('Post not found');

  const [decorated] = await decoratePosts([post], req.user?._id);
  res.json({ success: true, post: decorated });
});

export const updatePost = asyncHandler(async (req, res) => {
  const post = await Post.findById(req.params.id);
  if (!post) throw ApiError.notFound('Post not found');
  if (String(post.author) !== String(req.user._id)) {
    throw ApiError.forbidden('You can only edit your own posts');
  }

  const files = req.files || [];
  const nextContent = req.body.content !== undefined ? String(req.body.content).trim() : post.content;

  if (!nextContent && !files.length && !post.media.length) {
    throw ApiError.badRequest('A post needs text or media');
  }
  if (nextContent.length > 2200) {
    throw ApiError.badRequest('Post content must be at most 2200 characters');
  }

  if (files.length) {
    await Promise.all(post.media.map((item) => deleteAsset(item)));
    const media = [];
    for (const file of files.slice(0, 4)) {
      const uploaded = await uploadBuffer(file, { folder: 'posts' });
      media.push({ ...uploaded, type: 'image' });
    }
    post.media = media;
  }

  const previousMentions = new Set(post.mentions.map(String));
  const nextMentionIds = await resolveMentions(nextContent);

  post.content = nextContent;
  post.tags = extractHashtags(nextContent);
  post.mentions = nextMentionIds;
  post.isEdited = true;
  await post.save();

  const newMentions = nextMentionIds.filter((id) => !previousMentions.has(String(id)));
  await Promise.all(
    newMentions.map((id) =>
      createNotification({
        recipient: id,
        sender: req.user._id,
        type: 'mention',
        post: post._id,
        message: nextContent.slice(0, 120),
      }),
    ),
  );

  await post.populate('author', AUTHOR_FIELDS);
  const [decorated] = await decoratePosts([post], req.user._id);
  res.json({ success: true, message: 'Post updated', post: decorated });
});

export const deletePost = asyncHandler(async (req, res) => {
  const post = await Post.findById(req.params.id);
  if (!post) throw ApiError.notFound('Post not found');

  const isOwner = String(post.author) === String(req.user._id);
  const isAdmin = req.user.role === 'admin';
  if (!isOwner && !isAdmin) throw ApiError.forbidden('You cannot delete this post');

  await Promise.all(post.media.map((item) => deleteAsset(item)));

  const comments = await Comment.find({ post: post._id }).select('_id');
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

  res.json({ success: true, message: 'Post deleted' });
});

export const likePost = asyncHandler(async (req, res) => {
  const post = await Post.findById(req.params.id);
  if (!post || post.isHidden) throw ApiError.notFound('Post not found');

  const existing = await Like.findOne({ user: req.user._id, post: post._id });
  if (!existing) {
    await Like.create({ user: req.user._id, post: post._id });
    await Post.updateOne({ _id: post._id }, { $inc: { likeCount: 1 } });
    await createNotification({
      recipient: post.author,
      sender: req.user._id,
      type: 'like',
      post: post._id,
    });
  }

  const fresh = await Post.findById(post._id).select('likeCount');
  res.json({ success: true, liked: true, likeCount: fresh.likeCount });
});

export const unlikePost = asyncHandler(async (req, res) => {
  const post = await Post.findById(req.params.id);
  if (!post) throw ApiError.notFound('Post not found');

  const removed = await Like.findOneAndDelete({ user: req.user._id, post: post._id });
  if (removed) {
    await Post.updateOne({ _id: post._id, likeCount: { $gt: 0 } }, { $inc: { likeCount: -1 } });
  }

  const fresh = await Post.findById(post._id).select('likeCount');
  res.json({ success: true, liked: false, likeCount: fresh.likeCount });
});

export const bookmarkPost = asyncHandler(async (req, res) => {
  const post = await Post.findById(req.params.id);
  if (!post || post.isHidden) throw ApiError.notFound('Post not found');

  const existing = await Bookmark.findOne({ user: req.user._id, post: post._id });
  if (!existing) {
    await Bookmark.create({ user: req.user._id, post: post._id });
    await Post.updateOne({ _id: post._id }, { $inc: { bookmarkCount: 1 } });
  }

  const fresh = await Post.findById(post._id).select('bookmarkCount');
  res.json({ success: true, bookmarked: true, bookmarkCount: fresh.bookmarkCount });
});

export const unbookmarkPost = asyncHandler(async (req, res) => {
  const post = await Post.findById(req.params.id);
  if (!post) throw ApiError.notFound('Post not found');

  const removed = await Bookmark.findOneAndDelete({ user: req.user._id, post: post._id });
  if (removed) {
    await Post.updateOne(
      { _id: post._id, bookmarkCount: { $gt: 0 } },
      { $inc: { bookmarkCount: -1 } },
    );
  }

  const fresh = await Post.findById(post._id).select('bookmarkCount');
  res.json({ success: true, bookmarked: false, bookmarkCount: fresh.bookmarkCount });
});

export const getBookmarks = asyncHandler(async (req, res) => {
  const { page, limit, skip } = paginate(req.query.page, req.query.limit);

  const bookmarks = await Bookmark.find({ user: req.user._id })
    .sort({ createdAt: -1 })
    .skip(skip)
    .limit(limit + 1)
    .populate({
      path: 'post',
      populate: { path: 'author', select: AUTHOR_FIELDS },
    });

  const hasMore = bookmarks.length > limit;
  const sliced = hasMore ? bookmarks.slice(0, limit) : bookmarks;
  const posts = sliced.map((item) => item.post).filter((post) => post && !post.isHidden);
  const decorated = await decoratePosts(posts, req.user._id);

  res.json({ success: true, posts: decorated, page, hasMore });
});

export const searchPosts = asyncHandler(async (req, res) => {
  const q = (req.query.q || '').trim();
  const { page, limit, skip } = paginate(req.query.page, req.query.limit);
  if (!q) return res.json({ success: true, posts: [], page, hasMore: false });

  const regex = new RegExp(escapeRegex(q), 'i');
  const query = {
    isHidden: false,
    $or: [{ content: regex }, { tags: regex }],
  };

  const posts = await Post.find(query)
    .sort({ createdAt: -1 })
    .skip(skip)
    .limit(limit + 1)
    .populate('author', AUTHOR_FIELDS);

  const hasMore = posts.length > limit;
  const sliced = hasMore ? posts.slice(0, limit) : posts;
  const decorated = await decoratePosts(sliced, req.user?._id);

  res.json({ success: true, posts: decorated, page, hasMore });
});

export const getPostsByTag = asyncHandler(async (req, res) => {
  const tag = (req.params.tag || '').toLowerCase().replace(/^#/, '');
  const { page, limit, skip } = paginate(req.query.page, req.query.limit);

  const posts = await Post.find({ tags: tag, isHidden: false })
    .sort({ createdAt: -1 })
    .skip(skip)
    .limit(limit + 1)
    .populate('author', AUTHOR_FIELDS);

  const hasMore = posts.length > limit;
  const sliced = hasMore ? posts.slice(0, limit) : posts;
  const decorated = await decoratePosts(sliced, req.user?._id);

  res.json({ success: true, tag, posts: decorated, page, hasMore });
});
