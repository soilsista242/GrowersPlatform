// packages/backend/src/app.ts
import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import cookieParser from 'cookie-parser';
import rateLimit from 'express-rate-limit';
import 'express-async-errors';
import 'dotenv/config';

import { prisma } from './lib/prisma';
import { authRouter } from './routes/auth';
import { farmsRouter } from './routes/farms';
import { staffRouter } from './routes/staff';
import { exportRouter } from './routes/export';
import { aiRouter } from './routes/ai';
import { errorHandler, notFound } from './middleware/error';
import { requestId } from './middleware/requestId';
import { responseLogger } from './middleware/logger';

export const app = express();

app.set('trust proxy', 1);

app.use(helmet());
app.use(cors({
  origin: process.env.CORS_ORIGIN || 'http://localhost:3000',
  credentials: true,
}));
app.use(express.json({ limit: '2mb' }));
app.use(cookieParser());
app.use(requestId);
app.use(responseLogger);

app.get('/health', async (_req, res) => {
  const started = Date.now();
  let dbStatus = 'disconnected';
  try {
    await prisma.$queryRaw`SELECT 1`;
    dbStatus = 'connected';
  } catch {
    dbStatus = 'disconnected';
  }
  res.json({
    ok: dbStatus === 'connected',
    service: 'soilsista-backend',
    version: '1.0.0',
    database: dbStatus,
    uptimeSeconds: Math.round(process.uptime()),
    timestamp: new Date().toISOString(),
    responseTimeMs: Date.now() - started,
  });
});

// Rate limit auth routes
app.use('/api/auth', rateLimit({ windowMs: 15 * 60 * 1000, max: 50, standardHeaders: true }));

app.use('/api/auth', authRouter);
app.use('/api/farms', farmsRouter);
app.use('/api/staff', staffRouter);
app.use('/api/export', exportRouter);
app.use('/api/ai', aiRouter);

app.use(notFound);
app.use(errorHandler);
