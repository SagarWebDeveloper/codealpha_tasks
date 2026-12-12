import crypto from 'crypto';
import jwt from 'jsonwebtoken';
import { env } from '../config/env.js';

export const signToken = (userId) =>
  jwt.sign({ id: String(userId) }, env.jwtSecret, { expiresIn: env.jwtExpiresIn });

export const verifyToken = (token) => jwt.verify(token, env.jwtSecret);

export const cookieOptions = () => ({
  httpOnly: true,
  secure: env.cookieSecure,
  sameSite: env.cookieSameSite,
  maxAge: 7 * 24 * 60 * 60 * 1000,
  path: '/',
});

export const setAuthCookie = (res, token) => {
  res.cookie(env.cookieName, token, cookieOptions());
};

export const clearAuthCookie = (res) => {
  res.clearCookie(env.cookieName, { ...cookieOptions(), maxAge: 0 });
};

export const createRandomToken = () => {
  const token = crypto.randomBytes(32).toString('hex');
  const hashed = crypto.createHash('sha256').update(token).digest('hex');
  return { token, hashed };
};

export const hashToken = (token) => crypto.createHash('sha256').update(token).digest('hex');
