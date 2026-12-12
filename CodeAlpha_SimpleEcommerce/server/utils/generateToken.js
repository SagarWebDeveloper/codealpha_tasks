import jwt from 'jsonwebtoken';

export const generateToken = (userId) =>
  jwt.sign({ id: userId }, process.env.JWT_SECRET, {
    expiresIn: process.env.JWT_EXPIRES_IN || '7d',
  });

const cookieOptions = () => {
  const isProd = process.env.NODE_ENV === 'production';
  return {
    httpOnly: true,
    secure: isProd,
    sameSite: isProd ? 'none' : 'lax',
    maxAge: 7 * 24 * 60 * 60 * 1000,
  };
};

export const setTokenCookie = (res, token) => {
  res.cookie('token', token, cookieOptions());
};

export const clearTokenCookie = (res) => {
  res.cookie('token', '', {
    ...cookieOptions(),
    expires: new Date(0),
    maxAge: 0,
  });
};

export const sendTokenResponse = (res, user, statusCode = 200) => {
  const token = generateToken(user._id);
  setTokenCookie(res, token);
  res.status(statusCode).json({
    success: true,
    token,
    user,
  });
};
