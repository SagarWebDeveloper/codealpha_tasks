import User from '../models/User.js';
import { env } from '../config/env.js';
import { ApiError } from '../utils/ApiError.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import {
  createRandomToken,
  hashToken,
  setAuthCookie,
  clearAuthCookie,
  signToken,
} from '../utils/token.js';
import { normalizeEmail, normalizeUsername } from '../utils/slug.js';
import { sendPasswordResetEmail, sendVerificationEmail } from '../services/emailService.js';

const publicUser = (user) => user.toJSON();

export const register = asyncHandler(async (req, res) => {
  const { name, password } = req.body;
  const email = normalizeEmail(req.body.email);
  const username = normalizeUsername(req.body.username);

  const existing = await User.findOne({
    $or: [{ email }, { username }],
  }).select('email username');
  if (existing) {
    throw ApiError.conflict(
      existing.email === email ? 'An account with this email already exists' : 'That username is taken',
    );
  }

  const { token: verifyToken, hashed: verifyHashed } = createRandomToken();

  const user = await User.create({
    name,
    email,
    username,
    password,
    emailVerificationToken: verifyHashed,
    emailVerificationExpires: new Date(Date.now() + env.verifyTokenTtl * 60 * 1000),
  });

  const verifyUrl = `${env.clientUrl}/verify-email/${verifyToken}`;
  await sendVerificationEmail(user, verifyUrl);

  setAuthCookie(res, signToken(user._id));

  res.status(201).json({
    success: true,
    message: 'Welcome to ConnectSphere!',
    user: publicUser(user),
    ...(!env.isProduction ? { devVerificationUrl: verifyUrl } : {}),
  });
});

export const login = asyncHandler(async (req, res) => {
  const identifier = (req.body.identifier || '').trim().toLowerCase();
  const { password } = req.body;

  const user = await User.findOne({
    $or: [{ email: identifier }, { username: identifier }],
  }).select('+password');

  if (!user || !(await user.comparePassword(password))) {
    throw ApiError.unauthorized('Invalid email/username or password');
  }
  if (user.isBanned) throw ApiError.forbidden('Your account has been suspended');

  user.lastSeen = new Date();
  await user.save({ validateBeforeSave: false });

  setAuthCookie(res, signToken(user._id));
  res.json({ success: true, message: 'Welcome back!', user: publicUser(user) });
});

export const logout = asyncHandler(async (_req, res) => {
  clearAuthCookie(res);
  res.json({ success: true, message: 'Signed out' });
});

export const changePassword = asyncHandler(async (req, res) => {
  const { currentPassword, newPassword } = req.body;
  const user = await User.findById(req.user._id).select('+password');
  if (!user) throw ApiError.notFound('Account not found');

  const matches = await user.comparePassword(currentPassword);
  if (!matches) throw ApiError.badRequest('Current password is incorrect');
  if (currentPassword === newPassword) {
    throw ApiError.badRequest('New password must be different from your current password');
  }

  user.password = newPassword;
  await user.save();

  setAuthCookie(res, signToken(user._id));
  res.json({ success: true, message: 'Password updated successfully' });
});

export const getMe = asyncHandler(async (req, res) => {
  res.json({ success: true, user: publicUser(req.user) });
});

export const forgotPassword = asyncHandler(async (req, res) => {
  const email = normalizeEmail(req.body.email);
  const user = await User.findOne({ email });

  let devResetUrl;
  if (user) {
    const { token, hashed } = createRandomToken();
    user.passwordResetToken = hashed;
    user.passwordResetExpires = new Date(Date.now() + env.resetTokenTtl * 60 * 1000);
    await user.save({ validateBeforeSave: false });

    const resetUrl = `${env.clientUrl}/reset-password/${token}`;
    await sendPasswordResetEmail(user, resetUrl);
    if (!env.isProduction) devResetUrl = resetUrl;
  }

  res.json({
    success: true,
    message: 'If an account exists for that email, a password reset link has been sent.',
    ...(!env.isProduction && devResetUrl ? { devResetUrl } : {}),
  });
});

export const resetPassword = asyncHandler(async (req, res) => {
  const hashed = hashToken(req.params.token);
  const user = await User.findOne({
    passwordResetToken: hashed,
    passwordResetExpires: { $gt: new Date() },
  }).select('+passwordResetToken +passwordResetExpires');

  if (!user) throw ApiError.badRequest('This reset link is invalid or has expired');

  user.password = req.body.password;
  user.passwordResetToken = undefined;
  user.passwordResetExpires = undefined;
  await user.save();

  setAuthCookie(res, signToken(user._id));
  res.json({ success: true, message: 'Password updated. You are now signed in.', user: publicUser(user) });
});

export const verifyEmail = asyncHandler(async (req, res) => {
  const hashed = hashToken(req.params.token);
  const user = await User.findOne({
    emailVerificationToken: hashed,
    emailVerificationExpires: { $gt: new Date() },
  }).select('+emailVerificationToken +emailVerificationExpires');

  if (!user) throw ApiError.badRequest('This verification link is invalid or has expired');

  user.emailVerified = true;
  user.emailVerificationToken = undefined;
  user.emailVerificationExpires = undefined;
  await user.save({ validateBeforeSave: false });

  res.json({ success: true, message: 'Email verified successfully', user: publicUser(user) });
});

export const resendVerification = asyncHandler(async (req, res) => {
  if (req.user.emailVerified) throw ApiError.badRequest('Your email is already verified');

  const { token, hashed } = createRandomToken();
  req.user.emailVerificationToken = hashed;
  req.user.emailVerificationExpires = new Date(Date.now() + env.verifyTokenTtl * 60 * 1000);
  await req.user.save({ validateBeforeSave: false });

  const verifyUrl = `${env.clientUrl}/verify-email/${token}`;
  await sendVerificationEmail(req.user, verifyUrl);

  res.json({
    success: true,
    message: 'Verification email sent',
    ...(!env.isProduction ? { devVerificationUrl: verifyUrl } : {}),
  });
});
