const path = require('path');
const dotenv = require('dotenv');

// Load .env from the project root (works when running from the root with
// `node server/server.js`, and also when running inside /server).
dotenv.config({ path: path.join(__dirname, '..', '..', '.env') });
dotenv.config();

const isProd = process.env.NODE_ENV === 'production';

const config = {
  port: parseInt(process.env.PORT, 10) || 3000,
  nodeEnv: process.env.NODE_ENV || 'development',
  isProd,
  // Optional. Empty means "same origin" (we serve the client ourselves).
  clientOrigin: process.env.CLIENT_ORIGIN || '',
  // Optional. Empty means "use the in-memory store".
  mongoUri: process.env.MONGO_URI || '',
  jwtSecret: process.env.JWT_SECRET || 'dev_only_insecure_secret_change_me',
  jwtExpiresIn: process.env.JWT_EXPIRES_IN || '7d',
  turn: {
    url: process.env.TURN_URL || '',
    username: process.env.TURN_USERNAME || '',
    credential: process.env.TURN_CREDENTIAL || ''
  },
  maxRoomSize: Math.max(2, parseInt(process.env.MAX_ROOM_SIZE, 10) || 4),
  useHttps: process.env.USE_HTTPS === 'true',
  sslKeyPath: process.env.SSL_KEY_PATH || '',
  sslCertPath: process.env.SSL_CERT_PATH || ''
};

if (isProd && config.jwtSecret === 'dev_only_insecure_secret_change_me') {
  console.warn('[config] WARNING: set a strong JWT_SECRET before running in production.');
}

module.exports = config;
