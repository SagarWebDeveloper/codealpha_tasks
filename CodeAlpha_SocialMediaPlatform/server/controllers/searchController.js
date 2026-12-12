import User from '../models/User.js';
import Post from '../models/Post.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { escapeRegex, decoratePosts, decorateUsers } from '../utils/serializers.js';

export const search = asyncHandler(async (req, res) => {
  const q = (req.query.q || '').trim();
  if (!q) return res.json({ success: true, users: [], posts: [], tags: [] });

  const regex = new RegExp(escapeRegex(q), 'i');

  const [users, posts] = await Promise.all([
    User.find({ isBanned: false, $or: [{ username: regex }, { name: regex }] })
      .sort({ followersCount: -1 })
      .limit(6)
      .select('name username avatar bio followersCount'),
    Post.find({ isHidden: false, $or: [{ content: regex }, { tags: regex }] })
      .sort({ createdAt: -1 })
      .limit(12)
      .populate('author', 'name username avatar'),
  ]);

  const tagCounts = new Map();
  posts.forEach((post) => {
    post.tags.forEach((tag) => {
      if (tag.includes(q.toLowerCase())) tagCounts.set(tag, (tagCounts.get(tag) || 0) + 1);
    });
  });
  const tags = [...tagCounts.entries()]
    .map(([tag, count]) => ({ tag, count }))
    .sort((a, b) => b.count - a.count)
    .slice(0, 8);

  const [decoratedUsers, decoratedPosts] = await Promise.all([
    decorateUsers(users, req.user?._id),
    decoratePosts(posts, req.user?._id),
  ]);

  res.json({
    success: true,
    users: decoratedUsers.filter((user) => !user.isMe),
    posts: decoratedPosts,
    tags,
  });
});
