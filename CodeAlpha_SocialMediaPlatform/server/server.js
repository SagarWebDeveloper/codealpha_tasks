import http from 'http';
import path from 'path';
import { fileURLToPath } from 'url';
import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import morgan from 'morgan';
import cookieParser from 'cookie-parser';
import compression from 'compression';
import mongoose from 'mongoose';
import { Server } from 'socket.io';

import { env } from './config/env.js';
import { connectDB, disconnectDB } from './config/db.js';
import { setIO } from './sockets/io.js';
import { initSockets } from './sockets/index.js';
import { seedDatabase } from './seed/seedData.js';
import { apiLimiter } from './middleware/rateLimiters.js';
import { notFound, errorHandler } from './middleware/error.js';

import authRoutes from './routes/authRoutes.js';
import userRoutes from './routes/userRoutes.js';
import postRoutes from './routes/postRoutes.js';
import commentRoutes from './routes/commentRoutes.js';
import notificationRoutes from './routes/notificationRoutes.js';
import messageRoutes from './routes/messageRoutes.js';
import searchRoutes from './routes/searchRoutes.js';
import reportRoutes from './routes/reportRoutes.js';
import adminRoutes from './routes/adminRoutes.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));

const app = express();
const server = http.createServer(app);

const io = new Server(server, {
  cors: {
    origin: env.corsOrigins,
    credentials: true,
    methods: ['GET', 'POST'],
  },
});
setIO(io);
initSockets(io);

app.set('trust proxy', 1);
app.disable('x-powered-by');

app.use(
  helmet({
    crossOriginResourcePolicy: { policy: 'cross-origin' },
    contentSecurityPolicy: false,
  }),
);
app.use(compression());
app.use(
  cors({
    origin(origin, callback) {
      if (!origin || env.corsOrigins.includes(origin)) return callback(null, true);
      return callback(null, false);
    },
    credentials: true,
    methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
  }),
);
app.use(express.json({ limit: '1mb' }));
app.use(express.urlencoded({ extended: true, limit: '1mb' }));
app.use(cookieParser());
if (!env.isProduction) app.use(morgan('dev'));

app.use('/uploads', express.static(path.resolve(__dirname, 'uploads'), { maxAge: '7d' }));

app.get('/api/health', (_req, res) => {
  res.json({
    success: true,
    status: 'ok',
    service: 'ConnectSphere API',
    environment: env.nodeEnv,
    database: mongoose.connection.readyState === 1 ? 'connected' : 'disconnected',
    uptime: Math.round(process.uptime()),
    timestamp: new Date().toISOString(),
  });
});

app.use('/api', apiLimiter);
app.use('/api/auth', authRoutes);
app.use('/api/users', userRoutes);
app.use('/api/posts', postRoutes);
app.use('/api/comments', commentRoutes);
app.use('/api/notifications', notificationRoutes);
app.use('/api/messages', messageRoutes);
app.use('/api/search', searchRoutes);
app.use('/api/reports', reportRoutes);
app.use('/api/admin', adminRoutes);

app.use(notFound);
app.use(errorHandler);

const start = async () => {
  try {
    await connectDB();

    if (process.env.SEED_ON_START === 'true') {
      const summary = await seedDatabase();
      // eslint-disable-next-line no-console
      console.log(
        `[seed] Demo data ready — admin: ${summary.admin.email} / ${summary.admin.password} | demo users password: ${summary.demoPassword}`,
      );
    }

    server.listen(env.port, () => {
      // eslint-disable-next-line no-console
      console.log(`\n  ConnectSphere API running on http://localhost:${env.port}`);
      // eslint-disable-next-line no-console
      console.log(`  Health check: http://localhost:${env.port}/api/health`);
      // eslint-disable-next-line no-console
      console.log(`  Environment:  ${env.nodeEnv}\n`);
    });
  } catch (error) {
    // eslint-disable-next-line no-console
    console.error('[server] Failed to start:', error.message);
    process.exit(1);
  }
};

const shutdown = async (signal) => {
  // eslint-disable-next-line no-console
  console.log(`\n[server] ${signal} received. Shutting down gracefully...`);
  io.close();
  server.close(async () => {
    await disconnectDB();
    process.exit(0);
  });
  setTimeout(() => process.exit(1), 10000).unref();
};

process.on('SIGINT', () => shutdown('SIGINT'));
process.on('SIGTERM', () => shutdown('SIGTERM'));

start();

export { app, server };
