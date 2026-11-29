import jwt from 'jsonwebtoken';
import AppError from '../utils/AppError.js';
import User from '../models/userModel.js';

export const isAuthenticated = async (req, res, next) => {
  // 1. Get token from Authorization header
  const header = req.headers.authorization;
  if (!header?.startsWith('Bearer ')) {
    return next(
      new AppError('You are not logged in. Please log in to get access.', 401),
    );
  }
  const token = header.split(' ')[1];
  if (!token) {
    return next(new AppError('Invalid authentication token.', 401));
  }

  // 2. Verify token
  let decoded;
  try {
    decoded = jwt.verify(token, process.env.JWT_SECRET, {
      algorithms: ['HS256'],
    });
  } catch (error) {
    if (error.name === 'TokenExpiredError') {
      return next(
        new AppError('Access token expired. Please refresh your token.', 401),
      );
    }

    return next(
      new AppError('Invalid authentication token. Please log in again.', 401),
    );
  }

  // 3. Check if user still exists
  const currentUser = await User.findById(decoded.id);
  if (!currentUser) {
    return next(
      new AppError('The user belonging to this token no longer exists.', 401),
    );
  }

  // 4. Check if user changed password after token was issued
  if (
    currentUser.changedPasswordAfter &&
    currentUser.changedPasswordAfter(decoded.iat)
  ) {
    return next(
      new AppError('User recently changed password. Please log in again.', 401),
    );
  }
  // 5. Grant access
  req.user = currentUser;
  next();
};
