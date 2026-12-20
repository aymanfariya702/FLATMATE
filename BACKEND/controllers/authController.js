import { User } from '../models/index.js';
import {
  AUTH_COOKIE_NAME,
  generateAuthToken,
  getAuthCookieOptions,
} from '../utils/jwt.js';

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const SELF_REGISTER_ROLES = ['seeker', 'owner'];

const formatUserPayload = (user) => ({
  id: user._id,
  fullName: user.fullName,
  email: user.email,
  age: user.age,
  phoneNumber: user.phoneNumber,
  profilePhoto: user.profilePhoto,
  role: user.role,
  accountStatus: user.accountStatus,
  createdAt: user.createdAt,
});

/**
 * POST /api/auth/register
 * Registers a new seeker or property owner and sets an HTTP-only JWT cookie.
 */
export const registerUser = async (req, res, next) => {
  try {
    const {
      fullName,
      email,
      password,
      confirmPassword,
      accountType,
      isAgeConfirmed,
    } = req.body;

    const trimmedName = typeof fullName === 'string' ? fullName.trim() : '';
    const normalizedEmail =
      typeof email === 'string' ? email.trim().toLowerCase() : '';

    if (!trimmedName || trimmedName.length < 2) {
      return res.status(400).json({
        success: false,
        message: 'Full name must be at least 2 characters long.',
      });
    }

    if (!normalizedEmail || !EMAIL_REGEX.test(normalizedEmail)) {
      return res.status(400).json({
        success: false,
        message: 'Please provide a valid email address.',
      });
    }

    if (typeof password !== 'string' || password.length < 8) {
      return res.status(400).json({
        success: false,
        message: 'Password must be at least 8 characters long.',
      });
    }

    if (password !== confirmPassword) {
      return res.status(400).json({
        success: false,
        message: 'Password and confirm password do not match.',
      });
    }

    if (!SELF_REGISTER_ROLES.includes(accountType)) {
      return res.status(400).json({
        success: false,
        message: 'Account type must be either seeker or owner.',
      });
    }

    if (isAgeConfirmed !== true) {
      return res.status(400).json({
        success: false,
        message: 'Please confirm that you are at least 18 years old.',
      });
    }

    const existingUser = await User.findOne({ email: normalizedEmail });
    if (existingUser) {
      return res.status(409).json({
        success: false,
        message: 'An account with this email already exists.',
      });
    }

    const user = await User.create({
      fullName: trimmedName,
      email: normalizedEmail,
      password,
      role: accountType,
      isAgeConfirmed: true,
    });

    const token = generateAuthToken(user._id.toString(), user.role);
    res.cookie(AUTH_COOKIE_NAME, token, getAuthCookieOptions());

    return res.status(201).json({
      success: true,
      message: 'Account created successfully.',
      user: formatUserPayload(user),
    });
  } catch (error) {
    if (error.code === 11000) {
      return res.status(409).json({
        success: false,
        message: 'An account with this email already exists.',
      });
    }

    if (error.name === 'ValidationError') {
      const firstMessage =
        Object.values(error.errors)[0]?.message || 'Invalid registration data.';
      return res.status(400).json({
        success: false,
        message: firstMessage,
      });
    }

    return next(error);
  }
};

/**
 * POST /api/auth/login
 * Authenticates a user by email and password and issues an HTTP-only JWT cookie.
 */
export const loginUser = async (req, res, next) => {
  try {
    const { email, password } = req.body;
    const normalizedEmail =
      typeof email === 'string' ? email.trim().toLowerCase() : '';

    if (!normalizedEmail || !EMAIL_REGEX.test(normalizedEmail)) {
      return res.status(400).json({
        success: false,
        message: 'Please enter a valid email address.',
      });
    }

    if (typeof password !== 'string' || !password) {
      return res.status(400).json({
        success: false,
        message: 'Please enter your password.',
      });
    }

    const user = await User.findOne({ email: normalizedEmail }).select('+password');

    if (!user || !(await user.comparePassword(password))) {
      return res.status(401).json({
        success: false,
        message: 'Invalid email or password.',
      });
    }

    if (user.accountStatus !== 'active') {
      return res.status(403).json({
        success: false,
        message: 'This account is suspended or deactivated.',
      });
    }

    const token = generateAuthToken(user._id.toString(), user.role);
    res.cookie(AUTH_COOKIE_NAME, token, getAuthCookieOptions());

    return res.status(200).json({
      success: true,
      message: 'Logged in successfully.',
      user: formatUserPayload(user),
    });
  } catch (error) {
    return next(error);
  }
};

/**
 * POST /api/auth/logout
 * Clears the HTTP-only authentication cookie.
 */
export const logoutUser = (_req, res) => {
  const cookieOptions = getAuthCookieOptions();
  res.clearCookie(AUTH_COOKIE_NAME, {
    httpOnly: cookieOptions.httpOnly,
    secure: cookieOptions.secure,
    sameSite: cookieOptions.sameSite,
    path: cookieOptions.path,
  });

  return res.status(200).json({
    success: true,
    message: 'Logged out successfully.',
  });
};

/**
 * GET /api/auth/me
 * Returns the currently authenticated user profile.
 */
export const getCurrentUser = (req, res) => {
  return res.status(200).json({
    success: true,
    user: formatUserPayload(req.user),
  });
};
