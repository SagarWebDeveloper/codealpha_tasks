import dotenv from 'dotenv';
import mongoose from 'mongoose';
import connectDB from '../config/db.js';
import User from '../models/User.js';

dotenv.config();

const [, , cliName, cliEmail, cliPassword] = process.argv;

const name = cliName || process.env.ADMIN_NAME || 'Administrator';
const email = (cliEmail || process.env.ADMIN_EMAIL || '').trim().toLowerCase();
const password = cliPassword || process.env.ADMIN_PASSWORD || '';
const resetPassword = process.env.ADMIN_RESET_PASSWORD === 'true';

const emailPattern = /^\S+@\S+\.\S+$/;

const main = async () => {
  if (!process.env.MONGO_URI) {
    console.error(
      'MONGO_URI is not set. Add your MongoDB Atlas connection string to server/.env first.'
    );
    process.exit(1);
  }

  if (!email) {
    console.error(
      'Admin email is required.\nUsage: npm run create-admin -- "Admin Name" admin@example.com "StrongPass123"'
    );
    process.exit(1);
  }

  if (!emailPattern.test(email)) {
    console.error('Please provide a valid email address.');
    process.exit(1);
  }

  await connectDB();

  const existing = await User.findOne({ email }).select('+password');

  if (existing) {
    existing.role = 'admin';
    existing.isActive = true;
    if (name) existing.name = name;

    if (resetPassword) {
      if (password.length < 6) {
        console.error(
          'ADMIN_RESET_PASSWORD is true but the provided password is shorter than 6 characters.'
        );
        await mongoose.disconnect();
        process.exit(1);
      }
      existing.password = password;
    }

    await existing.save();
    console.log(
      `Updated existing account "${email}" -> role: admin${
        resetPassword ? ', password reset' : ' (password unchanged)'
      }.`
    );
  } else {
    if (password.length < 6) {
      console.error(
        'A password of at least 6 characters is required to create a new admin. Pass it as the 3rd argument or set ADMIN_PASSWORD.'
      );
      await mongoose.disconnect();
      process.exit(1);
    }

    await User.create({ name, email, password, role: 'admin' });
    console.log(`Created new admin account: ${email}.`);
  }

  await mongoose.disconnect();
  console.log('Done. Log in with these admin credentials and open the admin dashboard.');
};

main().catch(async (error) => {
  console.error('Failed to create/promote admin:', error.message);
  try {
    await mongoose.disconnect();
  } catch {
    // ignore disconnect errors
  }
  process.exit(1);
});
