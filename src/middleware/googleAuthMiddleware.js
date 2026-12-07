import passport from 'passport';
import AppError from '../utils/AppError.js';

export const googleAuthCallback = (req, res, next) => {
  passport.authenticate('google', { session: false }, (err, user, info) => {
    if (err) return next(err);

    if (!user) {
      const errors = {
        EMAIL_ALREADY_REGISTERED: {
          message:
            'An account with this email already exists. Please use your existing login method.',
          statusCode: 409,
        },
        INVALID_GOOGLE_EMAIL: {
          message: 'Google did not provide a verified email.',
          statusCode: 400,
        },
      };

      const error = errors[info?.code];

      if (error) {
        return next(new AppError(error.message, error.statusCode));
      }

      if (info?.message === 'access_denied') {
        return next(new AppError('Google sign-in was cancelled.', 400));
      }

      return next(new AppError('Google authentication failed.', 401));
    }

    req.user = user;
    next();
  })(req, res, next);
};
