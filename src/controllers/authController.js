import bcrypt from 'bcrypt';
import crypto from 'node:crypto';
import User from '../models/userModel.js';
import AppError from '../utils/AppError.js';
import RefreshToken from '../models/refreshTokenModel.js';
import {
  signAccessToken,
  createRefreshToken,
  setRefreshCookie,
  clearRefreshCookie,
  hashToken,
  REFRESH_COOKIE_NAME,
} from '../utils/tokens.js';

export const signup = async (req, res, next) => {
  const { name, email, password } = req.body;
  const existing = await User.findOne({ email });
  if (existing) {
    return next(new AppError('Email already exists', 409));
  }
  const user = await User.create({
    name,
    email,
    password,
  });

  res.status(201).json({
    status: 'Success',
    message: 'User created successfully',
    data: {
      user: {
        id: user._id,
        name: user.name,
        email: user.email,
      },
    },
  });
};

const DUMMY_HASH = bcrypt.hashSync('dummy-password', 12);

export const login = async (req, res, next) => {
  const { email, password } = req.body;

  const user = await User.findOne({ email }).select('+password');
  const passwordOk = await bcrypt.compare(
    password,
    user ? user.password : DUMMY_HASH,
  );

  if (!user || !passwordOk) {
    return next(new AppError('Invalid email or password', 401));
  }

  const token = signAccessToken(user._id);

  const family = crypto.randomUUID();
  const refreshToken = await createRefreshToken(user._id, family);

  setRefreshCookie(res, refreshToken);

  res.status(200).json({
    status: 'success',
    message: 'Logged in successfully.',
    accessToken: token,
    data: {
      user: {
        id: user._id,
        name: user.name,
        email: user.email,
      },
    },
  });
};

const rejectRefresh = (res, next, reason) => {
  console.warn(`Refresh token rejected: ${reason}`);

  clearRefreshCookie(res);

  return next(new AppError('Invalid session. Please log in again.', 401));
};

export const refresh = async (req, res, next) => {
  if (!req.cookies) {
    throw new Error('cookie-parser middleware is not configured');
  }

  const token = req.cookies[REFRESH_COOKIE_NAME];

  if (!token) {
    return rejectRefresh(res, next, 'missing token');
  }

  const tokenHash = hashToken(token);

  const storedToken = await RefreshToken.findOne({ tokenHash });

  if (!storedToken) {
    return rejectRefresh(res, next, 'unknown token');
  }

  if (storedToken.usedAt) {
    await RefreshToken.updateMany(
      { family: storedToken.family, revokedAt: null },
      { $set: { revokedAt: new Date() } },
    );

    return rejectRefresh(res, next, 'token reuse detected');
  }

  if (storedToken.revokedAt) {
    return rejectRefresh(res, next, 'revoked token');
  }

  if (storedToken.expiresAt <= new Date()) {
    return rejectRefresh(res, next, 'expired token');
  }

  const user = await User.findById(storedToken.user);

  if (!user) {
    return rejectRefresh(res, next, 'user no longer exists');
  }

  const updatedToken = await RefreshToken.findOneAndUpdate(
    {
      _id: storedToken._id,
      usedAt: null,
      revokedAt: null,
      expiresAt: { $gt: new Date() },
    },
    {
      $set: { usedAt: new Date() },
    },
    { new: true },
  );

  if (!updatedToken) {
    const latestToken = await RefreshToken.findById(storedToken._id);

    if (latestToken?.usedAt) {
      await RefreshToken.updateMany(
        { family: storedToken.family, revokedAt: null },
        { $set: { revokedAt: new Date() } },
      );

      return rejectRefresh(res, next, 'concurrent token reuse');
    }

    return rejectRefresh(res, next, 'token no longer valid');
  }

  const newRefreshToken = await createRefreshToken(
    user._id,
    storedToken.family,
  );

  setRefreshCookie(res, newRefreshToken);

  const accessToken = signAccessToken(user._id);

  res.status(200).json({
    status: 'success',
    message: 'Access token refreshed successfully',
    accessToken,
  });
};

export const logout = async (req, res, next) => {
  // 1. Read refresh token from cookie
  if (!req.cookies) {
    throw new Error('cookie-parser middleware is not configured');
  }

  const token = req.cookies[REFRESH_COOKIE_NAME];

  // 2. If token exists, revoke it in database
  if (token) {
    const tokenHash = hashToken(token);
    await RefreshToken.updateOne(
      {
        tokenHash,
        revokedAt: null,
      },
      {
        $set: { revokedAt: new Date() },
      },
    );
  }

  // 3. Clear refresh token cookie
  clearRefreshCookie(res);

  // 4. Send response
  res.status(200).json({
    status: 'success',
    message: 'Logged out successfully.',
  });
};
