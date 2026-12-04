/**
 * Helper script to create or promote an Admin account safely from the CLI.
 * Users cannot assign themselves the 'admin' role via the public signup API.
 *
 * Usage:
 *   node scripts/createAdmin.js <username> <email> <password>
 * Example:
 *   node scripts/createAdmin.js AdminUser admin@example.com admin123
 */
require('dotenv').config();
const bcrypt = require('bcrypt');
const mongoose = require('mongoose');
const User = require('../models/User');

async function createAdmin() {
  const [username, email, password] = process.argv.slice(2);

  if (!username || !email || !password) {
    console.log('Usage: node scripts/createAdmin.js <username> <email> <password>');
    process.exit(1);
  }

  try {
    await mongoose.connect(process.env.MONGO_URI);
    const normalizedEmail = email.trim().toLowerCase();

    const existing = await User.findOne({ email: normalizedEmail });
    if (existing) {
      existing.role = 'admin';
      await existing.save();
      console.log(`Existing user '${existing.email}' promoted to admin.`);
    } else {
      const salt = await bcrypt.genSalt(10);
      const hashedPassword = await bcrypt.hash(password, salt);

      await User.create({
        username: username.trim(),
        email: normalizedEmail,
        password: hashedPassword,
        role: 'admin',
      });
      console.log(`Admin account created for '${normalizedEmail}'.`);
    }
  } catch (error) {
    console.error('Failed to create admin:', error.message);
    process.exit(1);
  } finally {
    await mongoose.disconnect();
  }
}

createAdmin();
