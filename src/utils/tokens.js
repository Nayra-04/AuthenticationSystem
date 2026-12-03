import crypto from 'node:crypto';
import jwt from 'jsonwebtoken';
import { env } from '../config/env.js';
import RefreshToken from '../models/refreshTokenModel.js';
import VerificationToken from '../models/verificationTokenModel.js';

const COOKIE_NAME = 'refreshToken';
const TOKEN_TYPES = ['emailVerification', 'passwordReset', 'emailChange'];

const cookieOptions = {
  httpOnly: true,
  secure: env.nodeEnv === 'production',
  sameSite: 'strict',
  path: '/api/auth',
};

export function signAccessToken(userId) {
  return jwt.sign({ id: userId }, env.jwtAccessSecret, {
    expiresIn: env.jwtAccessExpiresIn,
    algorithm: 'HS256',
  });
}
export const hashToken = (token) => {
  return crypto.createHash('sha256').update(token).digest('hex');
};

export const generateRefreshToken = () => {
  return crypto.randomBytes(48).toString('hex');
};

export const createRefreshToken = async (userId, family) => {
  const token = generateRefreshToken();
  await RefreshToken.create({
    user: userId,
    tokenHash: hashToken(token),
    family,
    expiresAt: new Date(
      Date.now() + env.refreshTokenDays * 24 * 60 * 60 * 1000,
    ),
  });
  return token;
};

export function setRefreshCookie(res, token) {
  res.cookie(COOKIE_NAME, token, {
    ...cookieOptions,
    maxAge: env.refreshTokenDays * 24 * 60 * 60 * 1000,
  });
}

export function clearRefreshCookie(res) {
  res.clearCookie(COOKIE_NAME, cookieOptions);
}

export const generateVerificationToken = () => {
  return crypto.randomBytes(32).toString('hex');
};

export const createVerificationToken = async (
  userId,
  type,
  expiresInMinutes,
) => {
  if (!TOKEN_TYPES.includes(type)) {
    throw new Error('Invalid verification token type.');
  }

  const token = generateVerificationToken();
  const tokenHash = hashToken(token);
  const expiresAt = new Date(Date.now() + expiresInMinutes * 60 * 1000);
  await VerificationToken.create({
    user: userId,
    tokenHash,
    type,
    expiresAt,
  });
  return token;
};

export const REFRESH_COOKIE_NAME = COOKIE_NAME;
