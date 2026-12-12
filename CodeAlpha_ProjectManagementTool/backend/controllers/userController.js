import mongoose from 'mongoose';
import User from '../models/User.js';
import HttpError from '../utils/httpError.js';
import asyncHandler from '../utils/asyncHandler.js';
import { sanitizeUser } from '../utils/serialize.js';

const escapeRegex = (value) => value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

export const searchUsers = asyncHandler(async (req, res) => {
  const q = String(req.query.q || '').trim();
  if (q.length < 1) {
    return res.status(200).json({ success: true, message: 'Users', data: { users: [] } });
  }

  const regex = new RegExp(escapeRegex(q), 'i');
  const users = await User.find({
    _id: { $ne: req.user._id },
    $or: [{ username: regex }, { name: regex }, { email: regex }],
  })
    .select('username name email avatarUrl')
    .limit(10);

  res.status(200).json({ success: true, message: 'Users', data: { users } });
});

export const getMe = asyncHandler(async (req, res) => {
  res.status(200).json({
    success: true,
    message: 'Profile',
    data: { user: sanitizeUser(req.user) },
  });
});

export const updateMe = asyncHandler(async (req, res) => {
  const { name, avatarUrl } = req.body;

  if (typeof name === 'string') {
    if (!name.trim()) throw new HttpError(400, 'Name cannot be empty');
    req.user.name = name.trim();
  }
  if (typeof avatarUrl === 'string') {
    req.user.avatarUrl = avatarUrl;
  }

  await req.user.save();

  res.status(200).json({
    success: true,
    message: 'Profile updated',
    data: { user: sanitizeUser(req.user) },
  });
});

export const getUserById = asyncHandler(async (req, res) => {
  if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
    throw new HttpError(400, 'Invalid user id');
  }
  const user = await User.findById(req.params.id).select('username name email avatarUrl');
  if (!user) throw new HttpError(404, 'User not found');
  res.status(200).json({ success: true, message: 'User', data: { user } });
});

export default { searchUsers, getMe, updateMe, getUserById };
