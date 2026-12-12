import mongoose from 'mongoose';
import Post from '../models/Post.js';
import User from '../models/User.js';
import Like from '../models/Like.js';
import Comment from '../models/Comment.js';
import Bookmark from '../models/Bookmark.js';
import Follow from '../models/Follow.js';

const objectIds = (ids) =>
  ids.filter((id) => mongoose.isValidObjectId(id)).map((id) => new mongoose.Types.ObjectId(id));

export const recalcPostCounters = async (postIds = []) => {
  const ids = objectIds([...new Set(postIds.map(String))]);
  if (!ids.length) return;

  const [likeRows, commentRows, bookmarkRows] = await Promise.all([
    Like.aggregate([
      { $match: { post: { $in: ids } } },
      { $group: { _id: '$post', count: { $sum: 1 } } },
    ]),
    Comment.aggregate([
      { $match: { post: { $in: ids } } },
      { $group: { _id: '$post', count: { $sum: 1 } } },
    ]),
    Bookmark.aggregate([
      { $match: { post: { $in: ids } } },
      { $group: { _id: '$post', count: { $sum: 1 } } },
    ]),
  ]);

  const toMap = (rows) => new Map(rows.map((row) => [String(row._id), row.count]));
  const likes = toMap(likeRows);
  const comments = toMap(commentRows);
  const bookmarks = toMap(bookmarkRows);

  await Post.bulkWrite(
    ids.map((id) => ({
      updateOne: {
        filter: { _id: id },
        update: {
          $set: {
            likeCount: likes.get(String(id)) || 0,
            commentCount: comments.get(String(id)) || 0,
            bookmarkCount: bookmarks.get(String(id)) || 0,
          },
        },
      },
    })),
  );
};

export const recalcUserCounters = async (userIds = []) => {
  const ids = objectIds([...new Set(userIds.map(String))]);
  if (!ids.length) return;

  const [postRows, followerRows, followingRows] = await Promise.all([
    Post.aggregate([
      { $match: { author: { $in: ids } } },
      { $group: { _id: '$author', count: { $sum: 1 } } },
    ]),
    Follow.aggregate([
      { $match: { following: { $in: ids } } },
      { $group: { _id: '$following', count: { $sum: 1 } } },
    ]),
    Follow.aggregate([
      { $match: { follower: { $in: ids } } },
      { $group: { _id: '$follower', count: { $sum: 1 } } },
    ]),
  ]);

  const toMap = (rows) => new Map(rows.map((row) => [String(row._id), row.count]));
  const posts = toMap(postRows);
  const followers = toMap(followerRows);
  const following = toMap(followingRows);

  await User.bulkWrite(
    ids.map((id) => ({
      updateOne: {
        filter: { _id: id },
        update: {
          $set: {
            postsCount: posts.get(String(id)) || 0,
            followersCount: followers.get(String(id)) || 0,
            followingCount: following.get(String(id)) || 0,
          },
        },
      },
    })),
  );
};
