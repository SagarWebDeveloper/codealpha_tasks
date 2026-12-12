import { connectDB, disconnectDB } from '../config/db.js';
import { env } from '../config/env.js';
import { seedDatabase } from './seedData.js';

const run = async () => {
  if (!env.mongoUri) {
    // eslint-disable-next-line no-console
    console.error(
      [
        '',
        'MONGODB_URI is not set.',
        '',
        'Add your MongoDB Atlas connection string to server/.env, then run:',
        '  npm run seed',
        '',
      ].join('\n'),
    );
    process.exit(1);
  }

  try {
    await connectDB();
    const summary = await seedDatabase();
    // eslint-disable-next-line no-console
    console.log('\nDemo accounts');
    // eslint-disable-next-line no-console
    console.log('  Admin :', summary.admin.email, '/', summary.admin.password);
    // eslint-disable-next-line no-console
    console.log('  Demo  : any of the seeded emails /', summary.demoPassword);
    summary.demoUsers.forEach((user) => {
      // eslint-disable-next-line no-console
      console.log(`         ${user.email} (@${user.username})`);
    });
    // eslint-disable-next-line no-console
    console.log('');
    await disconnectDB();
    process.exit(0);
  } catch (error) {
    // eslint-disable-next-line no-console
    console.error('[seed] Failed:', error);
    await disconnectDB();
    process.exit(1);
  }
};

run();
