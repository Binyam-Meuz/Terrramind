const EmailCode = require('../models/EmailCode');
const crypto = require('crypto');

/**
 * Verify OTP code
 * @param {string} email - user's email
 * @param {string} code - OTP code entered by user
 * @param {'verify' | 'forgot'} purpose - OTP purpose
 */
async function verifyOTP(email, code, purpose) {
  const codeHash = crypto.createHash('sha256').update(code).digest('hex');

  const otpEntry = await EmailCode.findOne({ email, purpose, codeHash, used: false });

  if (!otpEntry) return { success: false, message: 'Invalid OTP' };
  if (otpEntry.expiresAt < new Date()) return { success: false, message: 'OTP expired' };

  otpEntry.used = true;
  await otpEntry.save();

  return { success: true, message: 'OTP verified' };
}

module.exports = verifyOTP;
