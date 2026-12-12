import rateLimit from 'express-rate-limit';
import { env } from '../config/env.js';

const base = {
  windowMs: env.rateLimit.windowMs,
  standardHeaders: true,
  legacyHeaders: false,
  message: { success: false, message: 'Too many requests. Please try again later.' },
};

export const apiLimiter = rateLimit({
  ...base,
  max: env.rateLimit.max,
});

export const authLimiter = rateLimit({
  ...base,
  max: env.rateLimit.authMax,
  message: { success: false, message: 'Too many authentication attempts. Please wait and try again.' },
});

export const writeLimiter = rateLimit({
  ...base,
  max: 120,
  message: { success: false, message: 'You are posting too fast. Please slow down.' },
});
