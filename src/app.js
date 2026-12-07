import express from 'express';
import morgan from 'morgan';
import helmet from 'helmet';
import cors from 'cors';
import authRoutes from './routes/authRoutes.js';
import userRoutes from './routes/userRoutes.js';
import { env } from './config/env.js';
import { notFound, errorHandler } from './middleware/errorMiddleware.js';
import cookieParser from 'cookie-parser';
import docsRouter from './docs/swagger.js';
import passport from './config/passport.js';

const app = express();

if (env.enableDocs) {
  app.use('/api-docs', docsRouter);
}

app.use(helmet());
app.use(
  cors({
    origin: env.clientUrl,
    credentials: true,
  }),
);
app.use(express.json({ limit: '10kb' }));
app.use(cookieParser());

app.use(morgan('dev'));

app.use(express.static('./public'));

app.use(passport.initialize());

// Health Check
app.get('/', (req, res) => {
  res.status(200).json({
    status: 'Success',
    message: 'Server is running',
  });
});

app.use('/api/auth', authRoutes);
app.use('/api/users', userRoutes);

app.use(notFound);
app.use(errorHandler);

export default app;
