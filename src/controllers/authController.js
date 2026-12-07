import bcrypt from 'bcrypt';
import crypto from 'node:crypto';
import mongoose from 'mongoose';
import User from '../models/userModel.js';
import AppError from '../utils/AppError.js';
import RefreshToken from '../models/refreshTokenModel.js';
import VerificationToken from '../models/verificationTokenModel.js';
import {
  signAccessToken,
  createRefreshToken,
  setRefreshCookie,
  clearRefreshCookie,
  hashToken,
  createVerificationToken,
  REFRESH_COOKIE_NAME,
} from '../utils/tokens.js';
import {
  sendVerificationEmail,
  sendPasswordResetEmail,
  sendEmail,
} from '../utils/emails.js';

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

  const verificationToken = await createVerificationToken(
    user._id,
    'emailVerification',
    24 * 60,
  );

  try {
    await sendVerificationEmail(user.email, verificationToken);
  } catch (error) {
    console.error('Verification email sending failed:', error);

    return next(
      new AppError(
        'Your account was created, but the verification email could not be sent. Please request a new email.',
        200,
      ),
    );
  }

  res.status(201).json({
    status: 'success',
    message:
      'Account created successfully. Please check your email to verify your account',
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
    user?.password || DUMMY_HASH,
  );

  if (!user || !user.password || !passwordOk) {
    return next(new AppError('Invalid email or password', 401));
  }

  if (!user.isEmailVerified) {
    return next(
      new AppError('Please verify your email before logging in.', 403),
    );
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
        photo: user.photo,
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

export const verifyEmail = async (req, res, next) => {
  const { token } = req.body;
  const tokenHash = hashToken(token);

  const session = await mongoose.startSession();

  let oldEmail = null;
  let verifiedUser = null;

  try {
    await session.withTransaction(async () => {
      const verificationToken = await VerificationToken.findOneAndUpdate(
        {
          tokenHash,
          type: { $in: ['emailVerification', 'emailChange'] },
          usedAt: null,
          expiresAt: { $gt: new Date() },
        },
        {
          $set: { usedAt: new Date() },
        },
        {
          new: true,
          session,
        },
      );

      if (!verificationToken) {
        throw new AppError(
          'Invalid, expired, or already used verification token.',
          400,
        );
      }

      const user = await User.findById(verificationToken.user)
        .select('+pendingEmail')
        .session(session);

      if (!user) {
        throw new AppError('User not found.', 404);
      }

      if (verificationToken.type === 'emailChange') {
        if (!user.pendingEmail) {
          throw new AppError('No pending email change found.', 400);
        }

        oldEmail = user.email;

        user.email = user.pendingEmail;
        user.pendingEmail = null;
        user.isEmailVerified = true;

        await VerificationToken.updateMany(
          {
            user: user._id,
            type: 'emailChange',
            usedAt: null,
          },
          {
            $set: { usedAt: new Date() },
          },
          { session },
        );
      } else {
        user.isEmailVerified = true;
      }

      await user.save({ session });

      verifiedUser = user;
    });

    if (oldEmail) {
      try {
        await sendEmail({
          to: oldEmail,
          subject: 'Your email address has been changed',
          text: `Your account email address has been changed. If you did not make this change, please contact support.`,
        });
      } catch (emailError) {
        console.error('Failed to send email change notification:', emailError);
      }
    }

    return res.status(200).json({
      status: 'success',
      message: 'Email verified successfully.',
      data: {
        user: {
          id: verifiedUser._id,
          name: verifiedUser.name,
          email: verifiedUser.email,
          isEmailVerified: verifiedUser.isEmailVerified,
        },
      },
    });
  } catch (error) {
    if (error.code === 11000) {
      return next(new AppError('This email address is already in use.', 409));
    }

    return next(error);
  } finally {
    await session.endSession();
  }
};

export const resendVerificationEmail = async (req, res) => {
  const { email } = req.body;

  const genericResponse = {
    status: 'success',
    message:
      'If the account exists and needs verification, a verification email will be sent.',
  };

  const user = await User.findOne({
    email: email.toLowerCase(),
  });

  if (!user || user.isEmailVerified) {
    return res.status(200).json(genericResponse);
  }

  // Invalidate previous unused verification tokens
  await VerificationToken.updateMany(
    {
      user: user._id,
      type: 'emailVerification',
      usedAt: null,
    },
    {
      $set: { usedAt: new Date() },
    },
  );

  const token = await createVerificationToken(user._id);

  try {
    await sendVerificationEmail(user.email, token);
  } catch (error) {
    console.error('Resend verification email failed:', error);
  }

  return res.status(200).json(genericResponse);
};

export const forgotPassword = async (req, res, next) => {
  const { email } = req.body;
  const genericResponse = {
    status: 'success',
    message:
      'If an account exists with this email, a password reset link will be sent.',
  };

  const user = await User.findOne({ email });

  // Do not reveal whether the account exists.
  if (!user) {
    return res.status(200).json(genericResponse);
  }

  const now = new Date();

  // Allow only one reset email per account every 60 seconds.
  const cooldownLimit = new Date(now.getTime() - 60 * 1000);

  const eligibleUser = await User.findOneAndUpdate(
    {
      _id: user._id,
      $or: [
        { passwordResetEmailLastSentAt: null },
        {
          passwordResetEmailLastSentAt: {
            $lte: cooldownLimit,
          },
        },
      ],
    },
    {
      $set: {
        passwordResetEmailLastSentAt: now,
      },
    },
    {
      returnDocument: 'after',
    },
  );
  if (!eligibleUser) {
    return res.status(200).json(genericResponse);
  }

  // Create a new reset token.
  const token = await createVerificationToken(user._id, 'passwordReset', 30);
  const tokenHash = hashToken(token);

  try {
    // Send the email first.
    await sendPasswordResetEmail(user.email, token);

    // Invalidate previous unused reset tokens only after successful sending.
    await VerificationToken.updateMany(
      {
        user: user._id,
        type: 'passwordReset',
        usedAt: null,
        tokenHash: { $ne: tokenHash },
      },
      {
        $set: {
          usedAt: new Date(),
        },
      },
    );
  } catch (error) {
    // Invalidate the newly created token if email sending fails.
    await VerificationToken.updateOne(
      {
        tokenHash,
        type: 'passwordReset',
      },
      {
        $set: {
          usedAt: new Date(),
        },
      },
    );

    // Allow the user to request another email.
    await User.updateOne(
      { _id: user._id },
      {
        $set: {
          passwordResetEmailLastSentAt: null,
        },
      },
    );

    console.error('Password reset email failed:', error);
  }

  return res.status(200).json(genericResponse);
};

export const resetPassword = async (req, res, next) => {
  const { token, password } = req.body;

  const tokenHash = hashToken(token);

  const session = await mongoose.startSession();

  let userEmail;

  try {
    await session.withTransaction(async () => {
      // 1. Find and consume the reset token atomically.
      const resetToken = await VerificationToken.findOneAndUpdate(
        {
          tokenHash,
          type: 'passwordReset',
          usedAt: null,
          expiresAt: { $gt: new Date() },
        },
        {
          $set: { usedAt: new Date() },
        },
        {
          returnDocument: 'after',
          session,
        },
      );

      if (!resetToken) {
        throw new AppError('Invalid or expired password reset token.', 400);
      }

      // 2. Find the account.
      const user = await User.findById(resetToken.user).session(session);

      if (!user) {
        throw new AppError(
          'The user belonging to this token no longer exists.',
          400,
        );
      }

      // 3. Update the password.
      // save() triggers the password hashing pre-save hook.
      user.password = password;

      await user.save({ session });

      userEmail = user.email;

      // 4. Revoke ALL refresh tokens for this user.
      await RefreshToken.updateMany(
        {
          user: user._id,
          revokedAt: null,
        },
        {
          $set: { revokedAt: new Date() },
        },
        { session },
      );

      // 5. Invalidate all other unused password reset tokens.
      await VerificationToken.updateMany(
        {
          user: user._id,
          type: 'passwordReset',
          usedAt: null,
        },
        {
          $set: { usedAt: new Date() },
        },
        { session },
      );
    });
  } catch (error) {
    return next(error);
  } finally {
    await session.endSession();
  }

  // 6. Notify the user after the transaction succeeds.
  try {
    await sendEmail({
      to: userEmail,
      subject: 'Your password has been changed',
      text: 'Your account password was successfully changed. If you did not make this change, please contact us immediately.',
      html: `
        <h2>Password Changed</h2>
        <p>Your account password was successfully changed.</p>
        <p>If you did not make this change, please contact us immediately.</p>
      `,
    });
  } catch (error) {
    console.error('Password change notification failed:', error);
  }

  return res.status(200).json({
    status: 'success',
    message: 'Password reset successfully. Please log in again.',
  });
};

export const googleAuth = async (req, res, next) => {
  try {
    const user = req.user;

    if (!user) {
      return next(new AppError('Google authentication failed.', 401));
    }

    const accessToken = signAccessToken(user._id);

    const family = crypto.randomUUID();

    const refreshToken = await createRefreshToken(user._id, family);

    setRefreshCookie(res, refreshToken);

    res.status(200).json({
      status: 'success',
      message: 'Google login successful.',
      accessToken,
      data: {
        user: {
          id: user._id,
          name: user.name,
          email: user.email,
          photo: user.photo,
          isEmailVerified: user.isEmailVerified,
        },
      },
    });
  } catch (error) {
    next(error);
  }
};

export const setPassword = async (req, res, next) => {
  const { newPassword } = req.body;
  const user = await User.findById(req.user._id).select('+password');

  if (!user) {
    return next(new AppError('User not found.', 404));
  }

  if (user.authProvider !== 'google') {
    return next(
      new AppError('This endpoint is only available for Google accounts.', 403),
    );
  }

  if (user.password) {
    return next(
      new AppError(
        'A password is already set. Please use the change-password endpoint.',
        409,
      ),
    );
  }

  user.password = newPassword;
  await user.save();

  await RefreshToken.updateMany(
    {
      user: user._id,
      revokedAt: null,
    },
    {
      $set: { revokedAt: new Date() },
    },
  );

  res.status(200).json({
    status: 'success',
    message: 'Password set successfully. Please log in again.',
  });
};
