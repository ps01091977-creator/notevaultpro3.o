const mongoose = require('mongoose');
const User = require('./models/User');
const dotenv = require('dotenv');

dotenv.config();

const seedAdmin = async () => {
  try {
    const email = (process.env.ADMIN_EMAIL || '').trim().toLowerCase();
    const password = process.env.ADMIN_PASSWORD;

    if (!email || !password) {
      console.error('Error: Please set ADMIN_EMAIL and ADMIN_PASSWORD environment variables before running seedAdmin.js.');
      process.exit(1);
    }

    await mongoose.connect(process.env.MONGODB_URI || 'mongodb://localhost:27017/notevaultpro');
    console.log('Connected to DB');

    const adminExists = await User.findOne({ email: new RegExp(`^${email.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}$`, 'i') });

    if (!adminExists) {
      await User.create({
        name: process.env.ADMIN_NAME || 'System Administrator',
        email,
        password,
        role: 'admin',
        isVerified: true
      });
      console.log(`Admin user created successfully for ${email}`);
    } else {
      adminExists.role = 'admin';
      adminExists.isVerified = true;
      adminExists.password = password;
      await adminExists.save();
      console.log(`Admin user updated successfully for ${email}`);
    }
  } catch (error) {
    console.error('Error seeding admin:', error.message);
    process.exit(1);
  } finally {
    await mongoose.disconnect();
    process.exit(0);
  }
};

seedAdmin();
