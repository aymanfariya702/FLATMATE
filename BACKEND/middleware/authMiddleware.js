import jwt from 'jsonwebtoken';
import { User } from '../models/index.js';
import { AUTH_COOKIE_NAME } from '../utils/jwt.js';

/**
 * Verifies the HTTP-only JWT cookie (or Bearer token if provided),
 * loads the authenticated user, and rejects suspended/deactivated accounts.
 */
export const protect = async (req, res, next) => {
  try {
    let token = req.cookies?.[AUTH_COOKIE_NAME];

    if (!token && req.headers.authorization?.startsWith('Bearer ')) {
      token = req.headers.authorization.split(' ')[1];
    }

    if (!token) {
      return res.status(401).json({
        success: false,
        message: 'Authentication required. Please log in to continue.',
      });
    }

    const secret = process.env.JWT_SECRET;
    if (!secret) {
      return res.status(500).json({
        success: false,
        message: 'Server authentication configuration error.',
      });
    }

    const decoded = jwt.verify(token, secret);
    const user = await User.findById(decoded.id).select('-password');

    if (!user) {
      return res.status(401).json({
        success: false,
        message: 'Session is no longer valid. Please log in again.',
      });
    }

    if (user.accountStatus !== 'active') {
      return res.status(403).json({
        success: false,
        message: 'Your account is currently inactive. Please contact support.',
      });
    }

    req.user = user;
    return next();
  } catch (error) {
    if (error.name === 'TokenExpiredError' || error.name === 'JsonWebTokenError') {
      return res.status(401).json({
        success: false,
        message: 'Your session has expired or is invalid. Please log in again.',
      });
    }

    return next(error);
  }
};

/**
 * Attaches req.user when a valid active session cookie/token is present,
 * and silently continues as anonymous otherwise.
 */
export const optionalProtect = async (req, _res, next) => {
  try {
    let token = req.cookies?.[AUTH_COOKIE_NAME];
    if (!token && req.headers.authorization?.startsWith('Bearer ')) {
      token = req.headers.authorization.split(' ')[1];
    }
    if (!token || !process.env.JWT_SECRET) {
      return next();
    }

    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    const user = await User.findById(decoded.id).select('-password');
    if (user && user.accountStatus === 'active') {
      req.user = user;
    }
  } catch {
    // Invalid or expired optional token: proceed anonymously
  }
  return next();
};

/**
 * Restricts route access to specific user roles.
 *
 * @param  {...string} allowedRoles
 */
export const authorizeRoles = (...allowedRoles) => (req, res, next) => {
  if (!req.user || !allowedRoles.includes(req.user.role)) {
    return res.status(403).json({
      success: false,
      message: 'You do not have permission to perform this action.',
    });
  }
  return next();
};
