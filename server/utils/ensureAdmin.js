const User = require('../models/User');

/**
 * Ensures an admin account exists when ADMIN_EMAIL and ADMIN_PASSWORD
 * are configured in environment variables. Safe and idempotent on startup.
 */
const ensureAdmin = async () => {
  const email = (process.env.ADMIN_EMAIL || '').trim().toLowerCase();
  const password = process.env.ADMIN_PASSWORD;

  if (!email || !password) {
    return;
  }

  try {
    const existing = await User.findOne({ email: new RegExp(`^${email.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}$`, 'i') });
    if (!existing) {
      await User.create({
        name: process.env.ADMIN_NAME || 'System Administrator',
        email,
        password,
        role: 'admin',
        isVerified: true
      });
      console.log(`Admin account bootstrapped for ${email}`);
    } else if (existing.role !== 'admin' || !existing.isVerified) {
      existing.role = 'admin';
      existing.isVerified = true;
      await existing.save();
      console.log(`Admin privileges & verification ensured for ${email}`);
    }
  } catch (err) {
    console.error('Failed to bootstrap admin account:', err.message);
  }
};

module.exports = ensureAdmin;
