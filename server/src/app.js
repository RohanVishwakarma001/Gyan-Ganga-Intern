import path from 'node:path';
import { fileURLToPath } from 'node:url';
import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import morgan from 'morgan';
import cookieParser from 'cookie-parser';

import { env } from './config/env.js';
import { globalLimiter } from './middleware/rateLimit.js';
import { notFound, errorHandler } from './middleware/error.js';
import { webhook } from './controllers/payment.controller.js';
import apiRoutes from './routes/index.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));

export function createApp() {
  const app = express();

  app.set('trust proxy', 1);
  app.use(helmet({ crossOriginResourcePolicy: { policy: 'cross-origin' } }));
  app.use(
    cors({
      origin: env.clientOrigin,
      credentials: true,
    }),
  );
  if (env.nodeEnv !== 'test') app.use(morgan('dev'));

  // Razorpay webhook needs the RAW body for signature verification — mount it
  // BEFORE the JSON body parser (blueprint §12.5).
  app.post('/api/payments/webhook', express.raw({ type: '*/*' }), webhook);

  app.use(express.json({ limit: '1mb' }));
  app.use(express.urlencoded({ extended: true }));
  app.use(cookieParser());
  app.use('/api', globalLimiter);

  // Serve locally-stored uploads when Cloudinary is not configured (dev).
  app.use('/uploads', express.static(path.resolve(__dirname, '../storage/uploads')));

  app.use('/api', apiRoutes);

  app.use(notFound);
  app.use(errorHandler);

  return app;
}

export default createApp;
