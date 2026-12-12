const path = require('path');
const fs = require('fs');
const http = require('http');
const https = require('https');
const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const rateLimit = require('express-rate-limit');
const { Server } = require('socket.io');

const config = require('./config/env');
const connectDb = require('./config/db');
const authRoutes = require('./routes/auth');
const roomRoutes = require('./routes/rooms');
const configRoutes = require('./routes/config');
const registerSignaling = require('./sockets/signaling');

async function main() {
  // Optional persistence. Without MONGO_URI the app runs on the in-memory store.
  await connectDb();

  const app = express();
  app.set('trust proxy', 1);

  // Security headers. CSP allows same-origin scripts, WebSocket connections and
  // the Google Fonts used by the UI. Media streams use blob:/srcObject (not CSP).
  app.use(
    helmet({
      contentSecurityPolicy: {
        useDefaults: true,
        directives: {
          'default-src': ["'self'"],
          'script-src': ["'self'"],
          'style-src': ["'self'", "'unsafe-inline'", 'https://fonts.googleapis.com'],
          'font-src': ["'self'", 'https://fonts.gstatic.com', 'data:'],
          'img-src': ["'self'", 'data:', 'blob:'],
          'media-src': ["'self'", 'blob:'],
          'connect-src': ["'self'", 'ws:', 'wss:'],
          'frame-ancestors': ["'self'"],
          'base-uri': ["'self'"],
          'form-action': ["'self'"],
          'object-src': ["'none'"]
        }
      },
      crossOriginEmbedderPolicy: false
    })
  );

  // In production, force HTTPS (and therefore WSS) so getUserMedia works.
  // Works both when TLS terminates at this process and at a reverse proxy.
  if (config.isProd) {
    app.use((req, res, next) => {
      if (req.secure || req.headers['x-forwarded-proto'] === 'https') return next();
      return res.redirect(301, 'https://' + req.headers.host + req.originalUrl);
    });
  }

  // CORS is disabled unless CLIENT_ORIGIN is configured, so the default is
  // strictly same-origin. A comma-separated list is supported for multiple
  // trusted origins (e.g. "https://app.example.com,https://admin.example.com").
  const allowedOrigins = config.clientOrigin
    ? config.clientOrigin.split(',').map((origin) => origin.trim()).filter(Boolean)
    : [];
  const corsOrigin = allowedOrigins.length ? allowedOrigins : false;
  app.use(cors({ origin: corsOrigin, credentials: true }));
  app.use(express.json({ limit: '200kb' }));

  const apiLimiter = rateLimit({
    windowMs: 15 * 60 * 1000,
    max: 300,
    standardHeaders: true,
    legacyHeaders: false
  });
  const authLimiter = rateLimit({
    windowMs: 15 * 60 * 1000,
    max: 30,
    standardHeaders: true,
    legacyHeaders: false,
    message: { error: 'Too many attempts. Please try again later.' }
  });

  app.get('/api/health', (_req, res) => res.json({ ok: true, uptime: process.uptime() }));
  app.use('/api/auth', authLimiter, authRoutes);
  app.use('/api/', apiLimiter);
  app.use('/api/rooms', roomRoutes);
  app.use('/api/config', configRoutes);

  // Static client (index.html + room.html + css/js).
  const clientDir = path.join(__dirname, '..', 'client');
  app.use(express.static(clientDir, { extensions: ['html'] }));
  app.get('/', (_req, res) => res.sendFile(path.join(clientDir, 'index.html')));

  // API 404 (do not fall through to HTML).
  app.use('/api', (_req, res) => res.status(404).json({ error: 'Not found.' }));

  // Central error handler (e.g. malformed JSON bodies).
  // eslint-disable-next-line no-unused-vars
  app.use((err, _req, res, _next) => {
    if (err && err.type === 'entity.parse.failed') {
      return res.status(400).json({ error: 'Malformed JSON body.' });
    }
    console.error('[server] unhandled error:', err && err.message);
    return res.status(500).json({ error: 'Internal server error.' });
  });

  // HTTPS-ready: use provided certs when configured, otherwise plain HTTP (dev).
  let server;
  if (config.useHttps) {
    if (!config.sslKeyPath || !config.sslCertPath) {
      throw new Error('USE_HTTPS=true requires SSL_KEY_PATH and SSL_CERT_PATH.');
    }
    server = https.createServer(
      {
        key: fs.readFileSync(config.sslKeyPath),
        cert: fs.readFileSync(config.sslCertPath)
      },
      app
    );
    console.log('[server] HTTPS enabled (WSS will be used automatically).');
  } else {
    server = http.createServer(app);
    if (config.isProd) {
      console.warn(
        '[server] WARNING: HTTP in production. Terminate TLS at a reverse proxy ' +
          'or set USE_HTTPS=true with certificates so getUserMedia/WSS work.'
      );
    }
  }

  const io = new Server(server, {
    cors: { origin: corsOrigin, methods: ['GET', 'POST'], credentials: true },
    // Signaling/chat metadata only; file bytes travel over RTCDataChannel.
    maxHttpBufferSize: 1e6
  });
  registerSignaling(io);

  server.listen(config.port, () => {
    const scheme = config.useHttps ? 'https' : 'http';
    console.log(`[server] MeetSphere listening on ${scheme}://localhost:${config.port}`);
  });
}

process.on('unhandledRejection', (reason) => {
  console.error('[process] unhandled rejection:', reason);
});

main().catch((err) => {
  console.error('Fatal startup error:', err);
  process.exit(1);
});
