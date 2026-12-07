import passport from 'passport';
import { Strategy as GoogleStrategy } from 'passport-google-oauth20';
import { env } from './env.js';
import User from '../models/userModel.js';

passport.use(
  new GoogleStrategy(
    {
      clientID: env.googleClientId,
      clientSecret: env.googleClientSecret,
      callbackURL: env.googleCallbackUrl,
    },
    async (accessToken, refreshToken, profile, done) => {
      try {
        const email = profile.emails?.[0]?.value?.toLowerCase();
        const isEmailVerified = profile._json?.email_verified === true;

        if (!email || !isEmailVerified) {
          return done(null, false, {
            code: 'INVALID_GOOGLE_EMAIL',
          });
        }
        const existingGoogleUser = await User.findOne({
          googleId: profile.id,
        });

        if (existingGoogleUser) {
          return done(null, existingGoogleUser);
        }

        const existingEmailUser = await User.findOne({ email });

        if (existingEmailUser) {
          return done(null, false, {
            code: 'EMAIL_ALREADY_REGISTERED',
          });
        }

        const user = await User.create({
          name: profile.displayName || email.split('@')[0],
          email,
          googleId: profile.id,
          authProvider: 'google',
          isEmailVerified: true,
        });

        return done(null, user);
      } catch (error) {
        if (error.code === 11000) {
          return done(null, false, {
            code: 'EMAIL_ALREADY_REGISTERED',
          });
        }

        return done(error, null);
      }
    },
  ),
);

export default passport;
