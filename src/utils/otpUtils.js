const crypto = require('crypto');
const EmailCode = require('../models/EmailCode');

/**
 * generateOTP - creates a 6-digit OTP
 */
function generateOTP() {
  return Math.floor(100000 + Math.random() * 900000).toString();
}

/**
 * hashOTP - hash OTP before storing
 */
function hashOTP(code) {
  return crypto.createHash('sha256').update(code).digest('hex');
}

/**
 * saveOTP - saves OTP to DB
 */
async function saveOTP(email, code, purpose) {
  const expiresAt = new Date(Date.now() + 10 * 60 * 1000); // 10 minutes
  const codeHash = hashOTP(code);

  const otpDoc = new EmailCode({ email, codeHash, purpose, expiresAt });
  await otpDoc.save();
  return otpDoc;
}

/**
 * verifyOTP - verifies OTP entered by user
 */
async function verifyOTP(email, code, purpose) {
  const codeHash = hashOTP(code);

  const otpDoc = await EmailCode.findOne({
    email,
    codeHash,
    purpose,
    used: false,
    expiresAt: { $gt: new Date() }
  });

  if (!otpDoc) return false;

  otpDoc.used = true;
  await otpDoc.save();
  return true;
}

module.exports = { generateOTP, saveOTP, verifyOTP };
