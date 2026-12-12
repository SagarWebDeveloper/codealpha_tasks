import dns from 'node:dns';
import mongoose from 'mongoose';
import { env } from './env.js';

mongoose.set('strictQuery', true);

// Some Windows/proxy setups make Node's c-ares resolver return ECONNREFUSED
// for SRV lookups even though the OS resolver works. An optional override lets
// those environments resolve MongoDB Atlas `mongodb+srv://` URIs.
const dnsServers = (process.env.MONGODB_DNS_SERVERS || '')
  .split(',')
  .map((server) => server.trim())
  .filter(Boolean);
if (dnsServers.length) dns.setServers(dnsServers);

export const connectDB = async () => {
  const uri = env.mongoUri;

  if (!uri) {
    throw new Error(
      'MONGODB_URI is required. Add your MongoDB Atlas connection string to server/.env.',
    );
  }

  mongoose.connection.on('connected', () => {
    // eslint-disable-next-line no-console
    console.log(`[db] MongoDB connected (${mongoose.connection.name})`);
  });
  mongoose.connection.on('error', (error) => {
    // eslint-disable-next-line no-console
    console.error('[db] MongoDB connection error:', error.message);
  });

  await mongoose.connect(uri, { serverSelectionTimeoutMS: 15000 });
  return mongoose.connection;
};

export const disconnectDB = async () => {
  await mongoose.connection.close().catch(() => {});
};
