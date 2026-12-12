import dotenv from 'dotenv';

dotenv.config();

const bool = (value, fallback = false) => {
  if (value === undefined) return fallback;
  return ['1', 'true', 'yes', 'on'].includes(String(value).toLowerCase());
};

const list = (value, fallback = []) =>
  (value ? value.split(',') : fallback).map((item) => item.trim()).filter(Boolean);

export const env = {
  nodeEnv: process.env.NODE_ENV || 'development',
  isProduction: process.env.NODE_ENV === 'production',
  port: Number(process.env.PORT || 5000),
  clientUrl: process.env.CLIENT_URL || 'http://localhost:5173',
  corsOrigins: list(
    process.env.CORS_ORIGINS,
    ['http://localhost:5173', 'http://localhost:4173', process.env.CLIENT_URL || 'http://localhost:5173'],
  ),
  mongoUri: process.env.MONGODB_URI || '',
  jwtSecret: process.env.JWT_SECRET || 'dev_only_insecure_secret_change_me',
  jwtExpiresIn: process.env.JWT_EXPIRES_IN || '7d',
  cookieName: process.env.COOKIE_NAME || 'connectsphere_token',
  cookieSecure: bool(process.env.COOKIE_SECURE, process.env.NODE_ENV === 'production'),
  cookieSameSite: process.env.COOKIE_SAME_SITE || (process.env.NODE_ENV === 'production' ? 'none' : 'lax'),
  resetTokenTtl: Number(process.env.RESET_TOKEN_TTL || 30),
  verifyTokenTtl: Number(process.env.VERIFY_TOKEN_TTL || 1440),
  cloudinary: {
    cloudName: process.env.CLOUDINARY_CLOUD_NAME || '',
    apiKey: process.env.CLOUDINARY_API_KEY || '',
    apiSecret: process.env.CLOUDINARY_API_SECRET || '',
    folder: process.env.CLOUDINARY_FOLDER || 'connectsphere',
  },
  smtp: {
    host: process.env.SMTP_HOST || '',
    port: Number(process.env.SMTP_PORT || 587),
    user: process.env.SMTP_USER || '',
    pass: process.env.SMTP_PASS || '',
    from: process.env.MAIL_FROM || 'ConnectSphere <no-reply@connectsphere.app>',
  },
  seed: {
    adminEmail: process.env.SEED_ADMIN_EMAIL || 'admin@connectsphere.dev',
    adminPassword: process.env.SEED_ADMIN_PASSWORD || 'Admin123!',
    adminUsername: process.env.SEED_ADMIN_USERNAME || 'admin',
  },
  rateLimit: {
    windowMs: Number(process.env.RATE_LIMIT_WINDOW_MS || 15 * 60 * 1000),
    max: Number(process.env.RATE_LIMIT_MAX || 300),
    authMax: Number(process.env.AUTH_RATE_LIMIT_MAX || 20),
  },
};

if (env.isProduction && env.jwtSecret.includes('change_me')) {
  // eslint-disable-next-line no-console
  console.warn('[security] JWT_SECRET is using the default value. Set a strong secret in production!');
}
