const mongoose = require('mongoose');
const config = require('./env');

/**
 * Connect to MongoDB if MONGO_URI is configured.
 * The app is fully usable without MongoDB: when it is absent (or unreachable)
 * the store module transparently falls back to an in-memory data store so the
 * demo works with zero external services installed.
 */
async function connectDb() {
  if (!config.mongoUri) {
    console.log('[db] MONGO_URI not set -> using in-memory store (data resets on restart).');
    return false;
  }
  try {
    await mongoose.connect(config.mongoUri, { serverSelectionTimeoutMS: 4000 });
    console.log('[db] MongoDB connected');
    return true;
  } catch (err) {
    console.error('[db] MongoDB connection failed:', err.message);
    console.warn('[db] Falling back to in-memory store.');
    return false;
  }
}

function isDbConnected() {
  return mongoose.connection.readyState === 1;
}

module.exports = connectDb;
module.exports.isDbConnected = isDbConnected;
