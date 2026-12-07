import 'dotenv/config';

const required = (name) => {
  const value = process.env[name];

  if (!value) {
    throw new Error(`Missing environment variable: ${name}`);
  }

  return value;
};

const positiveNumber = (name) => {
  const value = Number(required(name));

  if (!Number.isFinite(value) || value <= 0) {
    throw new Error(`${name} must be a positive number`);
  }

  return value;
};

export const env = {
  nodeEnv: process.env.NODE_ENV || 'development',
  mongoUri: required('MONGO_URI'),
  jwtAccessSecret: required('JWT_SECRET'),
  jwtAccessExpiresIn: required('JWT_EXPIRES_IN'),
  refreshTokenDays: positiveNumber('REFRESH_TOKEN_DAYS'),
  mail: {
    host: required('EMAIL_HOST'),
    port: positiveNumber('EMAIL_PORT'),
    user: required('EMAIL_USERNAME'),
    pass: required('EMAIL_PASSWORD'),
    from: required('EMAIL_FROM'),
  },
  googleClientId: required('GOOGLE_CLIENT_ID'),
  googleClientSecret: required('GOOGLE_CLIENT_SECRET'),
  googleCallbackUrl: required('GOOGLE_CALLBACK_URL'),
  enableDocs: process.env.ENABLE_DOCS === 'true',

  clientUrl: required('CLIENT_URL'),
};
