import fs from 'node:fs/promises';
import path from 'node:path';
import User from '../models/userModel.js';
import AppError from '../utils/AppError.js';
import RefreshToken from '../models/refreshTokenModel.js';
import VerificationToken from '../models/verificationTokenModel.js';
import { hashToken, createVerificationToken } from '../utils/tokens.js';
import { sendVerificationEmail, sendEmail } from '../utils/emails.js';

const userResponse = (user) => ({
  id: user._id,
  name: user.name,
  email: user.email,
  role: user.role,
  photo: user.photo,
  isEmailVerified: user.isEmailVerified,
});

export const getMe = (req, res) => {
  const user = req.user;
  res.status(200).json({
    status: 'success',
    data: {
      user: userResponse(user),
    },
  });
};

export const getAllUsers = async (req, res, next) => {
  const page = parseInt(req.query.page, 10) || 1;
  const limit = parseInt(req.query.limit, 10) || 10;
  const skip = (page - 1) * limit;
  const total = await User.countDocuments();

  const users = await User.find().sort('-createdAt').skip(skip).limit(limit);

  res.status(200).json({
    status: 'success',
    results: users.length,
    total,
    data: {
      users,
    },
  });
};

export const changePassword = async (req, res, next) => {
  try {
    const { currentPassword, password } = req.body;
    const user = await User.findById(req.user.id).select('+password');
    const isPasswordCorrect = await user.correctPassword(
      currentPassword,
      user.password,
    );
    if (!isPasswordCorrect) {
      return next(new AppError('Current password is incorrect.', 401));
    }
    user.password = password;
    user.save();
    await RefreshToken.updateMany(
      { user: user._id, revokedAt: null },
      { $set: { revokedAt: new Date() } },
    );

    return res.status(200).json({
      status: 'success',
      message: 'Password changed successfully. Please log in again.',
    });
  } catch (error) {
    return next(error);
  }
};

export const updateMe = async (req, res, next) => {
  try {
    const { name, email, currentPassword } = req.body;
    const user = await User.findById(req.user.id).select('+password');

    // Update name without requiring current password
    if (name !== undefined) {
      user.name = name;
    }

    // Handle email change separately
    if (email !== undefined && email !== user.email) {
      const isPasswordCorrect = await user.correctPassword(
        currentPassword,
        user.password,
      );

      if (!isPasswordCorrect) {
        return next(new AppError('Current password is incorrect.', 401));
      }

      const existingUser = await User.findOne({ email });

      if (existingUser) {
        return next(new AppError('Email already exists.', 409));
      }

      const pendingEmailUser = await User.findOne({
        pendingEmail: email,
      });

      if (pendingEmailUser) {
        return next(
          new AppError('This email is already pending verification.', 409),
        );
      }

      // Invalidate previous pending email verification tokens
      await VerificationToken.updateMany(
        {
          user: user._id,
          type: 'emailChange',
          usedAt: null,
        },
        {
          $set: { usedAt: new Date() },
        },
      );

      const token = await createVerificationToken(
        user._id,
        'emailChange',
        24 * 60,
      );

      const tokenHash = hashToken(token);

      user.pendingEmail = email;
      await user.save();

      try {
        await sendVerificationEmail(email, token);
      } catch (error) {
        user.pendingEmail = null;
        await user.save();

        await VerificationToken.updateOne(
          { tokenHash },
          { $set: { usedAt: new Date() } },
        );

        console.error('Pending email verification failed:', error);

        return next(
          new AppError(
            'Could not send verification email. Please try again.',
            503,
          ),
        );
      }

      try {
        await sendEmail({
          to: user.email,
          subject: 'Email change requested',
          text: 'A request was made to change your account email. If this was not you, please secure your account.',
          html: '<p>A request was made to change your account email. If this was not you, please secure your account.</p>',
        });
      } catch (error) {
        console.error('Old email notification failed:', error);
      }

      return res.status(200).json({
        status: 'success',
        message: 'Verification link sent to your new email address.',
        data: {
          name: user.name,
          email: user.email,
          pendingEmail: user.pendingEmail,
        },
      });
    }

    await user.save();

    return res.status(200).json({
      status: 'success',
      data: {
        user: userResponse(user),
      },
    });
  } catch (error) {
    if (error.code === 11000) {
      return next(new AppError('Email already exists.', 409));
    }

    return next(error);
  }
};

export const updateUserPhoto = async (req, res, next) => {
  if (!req.file) {
    return next(new AppError('Please upload a photo.', 400));
  }

  const user = await User.findById(req.user.id);

  if (!user) {
    await fs.unlink(req.file.outputPath).catch(() => {});
    return next(new AppError('User not found.', 404));
  }

  const oldPhoto = user.photo;

  try {
    user.photo = req.file.filename;
    await user.save();
  } catch (error) {
    await fs.unlink(req.file.outputPath).catch(() => {});
    throw error;
  }

  // Delete the old photo only after DB update succeeds.
  if (oldPhoto && oldPhoto !== 'default.jpg') {
    const oldPhotoPath = path.resolve(
      'public/img/users',
      path.basename(oldPhoto),
    );

    await fs.unlink(oldPhotoPath).catch((error) => {
      console.error('Failed to delete old photo:', error.message);
    });
  }

  return res.status(200).json({
    status: 'success',
    message: 'Profile photo updated successfully.',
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
