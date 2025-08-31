const express = require('express');
const router = express.Router();
const User = require('../models/User');
const sendOTP = require('../utils/sendOTP');
const { generateOTP, saveOTP, verifyOTP } = require('../utils/otpUtils');
const bcrypt = require('bcrypt');
const { registerUser, loginUser } = require('../controllers/authController');

// ------------------- SEND OTP -------------------
router.post('/send-otp', async (req, res) => {
  try {
    const { email, purpose } = req.body; // purpose: 'verify' or 'forgot'

    // check if email exists for password reset
    if (purpose === 'forgot') {
      const user = await User.findOne({ email });
      if (!user) return res.status(404).json({ message: 'User not found' });
    }

    const code = generateOTP();
    await saveOTP(email, code, purpose);
    await sendOTP(email, code);

    res.json({ message: 'OTP sent successfully ✅' });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Error sending OTP ❌' });
  }
});

// ------------------- VERIFY OTP -------------------
router.post('/verify-otp', async (req, res) => {
  try {
    const { email, code, purpose } = req.body;

    const isValid = await verifyOTP(email, code, purpose);
    if (!isValid) return res.status(400).json({ message: 'Invalid or expired OTP' });

    res.json({ message: 'OTP verified successfully ✅' });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Error verifying OTP ❌' });
  }
});

// ------------------- REGISTER -------------------
router.post('/register', registerUser);

// ------------------- LOGIN -------------------
router.post('/login', loginUser);

// ------------------- RESET PASSWORD -------------------
router.post('/reset-password', async (req, res) => {
  try {
    const { email, code, newPassword } = req.body;

    // verify OTP first
    const isValid = await verifyOTP(email, code, 'forgot');
    if (!isValid) return res.status(400).json({ message: 'Invalid or expired OTP' });

    const user = await User.findOne({ email });
    if (!user) return res.status(404).json({ message: 'User not found' });

    // hash new password and save
    const salt = await bcrypt.genSalt(10);
    user.passwordHash = await bcrypt.hash(newPassword, salt);
    await user.save();

    res.json({ message: 'Password reset successfully ✅' });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Error resetting password ❌' });
  }
});

module.exports = router;
