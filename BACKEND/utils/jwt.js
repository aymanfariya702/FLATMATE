import jwt from 'jsonwebtoken';

export const AUTH_COOKIE_NAME = 'mateflat_token';

/**
 * Generates a signed JWT containing minimal non-sensitive user claims.
 *
 * @param {string} userId
 * @param {string} role
 * @returns {string}
 */
export const generateAuthToken = (userId, role) => {
  const secret = process.env.JWT_SECRET;
  if (!secret) {
    throw new Error('JWT_SECRET is not configured in environment variables');
  }

  return jwt.sign({ id: userId, role }, secret, {
    expiresIn: process.env.JWT_EXPIRES_IN || '7d',
  });
};

/**
 * Returns HTTP-only cookie configuration for storing JWTs securely.
 *
 * @returns {import('express').CookieOptions}
 */
export const getAuthCookieOptions = () => {
  const isProduction = process.env.NODE_ENV === 'production';

  return {
    httpOnly: true,
    secure: isProduction,
    sameSite: isProduction ? 'none' : 'lax',
    maxAge: 7 * 24 * 60 * 60 * 1000, // 7 days
    path: '/',
  };
};
