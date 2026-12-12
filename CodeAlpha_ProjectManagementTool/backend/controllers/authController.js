import bcrypt from 'bcryptjs';
import User from '../models/User.js';
import HttpError from '../utils/httpError.js';
import asyncHandler from '../utils/asyncHandler.js';
import { sanitizeUser } from '../utils/serialize.js';
import { signToken, setAuthCookie, clearAuthCookie } from '../middleware/auth.js';

export const register = asyncHandler(async (req, res) => {
  const { username, email, name, password } = req.body;

  const normalizedUsername = String(username).trim().toLowerCase();
  const normalizedEmail = String(email).trim().toLowerCase();

  const existing = await User.findOne({
    $or: [{ username: normalizedUsername }, { email: normalizedEmail }],
  });
  if (existing) {
    throw new HttpError(409, 'A user with that username or email already exists');
  }

  const passwordHash = await bcrypt.hash(password, 10);
  const user = await User.create({
    username: normalizedUsername,
    email: normalizedEmail,
    name: String(name).trim(),
    passwordHash,
  });

  const token = signToken(user._id);
  setAuthCookie(res, token);

  res.status(201).json({
    success: true,
    message: 'Account created successfully',
    data: { user: sanitizeUser(user) },
  });
});

export const login = asyncHandler(async (req, res) => {
  const identifier = String(req.body.email || req.body.username || '').trim().toLowerCase();
  const { password } = req.body;

  if (!identifier || !password) {
    throw new HttpError(400, 'Please provide your email/username and password');
  }

  const user = await User.findOne({
    $or: [{ email: identifier }, { username: identifier }],
  });
  if (!user) {
    throw new HttpError(401, 'Invalid credentials');
  }

  const isMatch = await bcrypt.compare(password, user.passwordHash);
  if (!isMatch) {
    throw new HttpError(401, 'Invalid credentials');
  }

  const token = signToken(user._id);
  setAuthCookie(res, token);

  res.status(200).json({
    success: true,
    message: 'Logged in successfully',
    data: { user: sanitizeUser(user) },
  });
});

export const logout = asyncHandler(async (_req, res) => {
  clearAuthCookie(res);
  res.status(200).json({ success: true, message: 'Logged out successfully', data: null });
});

export const me = asyncHandler(async (req, res) => {
  res.status(200).json({
    success: true,
    message: 'Current user',
    data: { user: sanitizeUser(req.user) },
  });
});

export default { register, login, logout, me };
