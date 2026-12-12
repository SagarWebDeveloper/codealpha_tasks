import Like from '../models/Like.js';
import Bookmark from '../models/Bookmark.js';
import Follow from '../models/Follow.js';

const toPlain = (doc) => (doc?.toObject ? doc.toObject() : doc);

export const decoratePosts = async (posts, viewerId) => {
  const plain = posts.map(toPlain);
  if (!plain.length) return [];

  if (!viewerId) {
    return plain.map((post) => ({ ...post, isLiked: false, isBookmarked: false }));
  }

  const ids = plain.map((post) => post._id);
  const [likes, bookmarks] = await Promise.all([
    Like.find({ user: viewerId, post: { $in: ids } }).select('post').lean(),
    Bookmark.find({ user: viewerId, post: { $in: ids } }).select('post').lean(),
  ]);

  const liked = new Set(likes.map((item) => String(item.post)));
  const bookmarked = new Set(bookmarks.map((item) => String(item.post)));

  return plain.map((post) => ({
    ...post,
    isLiked: liked.has(String(post._id)),
    isBookmarked: bookmarked.has(String(post._id)),
  }));
};

export const decorateUsers = async (users, viewerId) => {
  const plain = users.map(toPlain).filter(Boolean);
  if (!plain.length) return [];

  if (!viewerId) return plain.map((user) => ({ ...user, isFollowing: false }));

  const ids = plain.map((user) => user._id);
  const follows = await Follow.find({ follower: viewerId, following: { $in: ids } })
    .select('following')
    .lean();
  const following = new Set(follows.map((item) => String(item.following)));

  return plain.map((user) => ({
    ...user,
    isFollowing: following.has(String(user._id)),
    isMe: String(user._id) === String(viewerId),
  }));
};

export const escapeRegex = (value = '') => value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
