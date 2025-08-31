// src/controllers/authController.js
const User = require('../models/User');
const bcrypt = require('bcrypt');
const jwt = require('jsonwebtoken');
const { generateOTP, saveOTP, verifyOTP } = require('../utils/otpUtils');
const sendOTP = require('../utils/sendOtp');

// ------------------- REGISTER -------------------
const registerUser = async (req, res) => {
  try {
    const { email, password } = req.body;

    const existingUser = await User.findOne({ email });
    if (existingUser) return res.status(400).json({ message: 'User already exists ❌' });

    const salt = await bcrypt.genSalt(10);
    const passwordHash = await bcrypt.hash(password, salt);

    // Optional alias
    function generateAlias() {
      const adjectives = ["Happy", "Calm", "Gentle", "Silver", "Blue", "Silent", "Brave", "Kind"];
      const nouns = ["Tiger", "River", "Cloud", "Fox", "Moon", "Star", "Leaf", "Wolf"];
      const adj = adjectives[Math.floor(Math.random() * adjectives.length)];
      const noun = nouns[Math.floor(Math.random() * nouns.length)];
      return `${adj}${noun}`;
    }

    const newUser = await User.create({
      email,
      passwordHash,
      alias: generateAlias(),
      role: 'user',
      isBanned: false,
    });

    // Optionally, send verification OTP
    const code = generateOTP();
    await saveOTP(email, code, 'verify');
    await sendOTP(email, code);

    // Generate JWT
    const token = jwt.sign(
      { userId: newUser._id, email: newUser.email, role: newUser.role },
      process.env.JWT_SECRET,
      { expiresIn: '7d' }
    );

    res.status(201).json({
      message: 'User registered ✅, OTP sent for verification',
      token,
      user: {
        id: newUser._id,
        email: newUser.email,
        role: newUser.role,
        alias: newUser.alias,
      },
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Error registering user ❌' });
  }
};

// ------------------- LOGIN -------------------
const loginUser = async (req, res) => {
  try {
    const { email, password } = req.body;

    const user = await User.findOne({ email });
    if (!user) return res.status(404).json({ message: 'User not found ❌' });

    const isMatch = await bcrypt.compare(password, user.passwordHash);
    if (!isMatch) return res.status(400).json({ message: 'Invalid password ❌' });

    const token = jwt.sign(
      { userId: user._id, email: user.email, role: user.role },
      process.env.JWT_SECRET,
      { expiresIn: '7d' }
    );

    res.json({
      message: 'Login successful ✅',
      token,
      user: {
        id: user._id,
        email: user.email,
        role: user.role,
        alias: user.alias || null,
      },
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Error logging in ❌' });
  }
};

// ------------------- SEND OTP -------------------
const sendOTPCode = async (req, res) => {
  try {
    const { email, purpose } = req.body; // purpose: 'verify' or 'forgot'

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
};

// ------------------- VERIFY OTP -------------------
const verifyOTPCode = async (req, res) => {
  try {
    const { email, code, purpose } = req.body;

    const isValid = await verifyOTP(email, code, purpose);
    if (!isValid) return res.status(400).json({ message: 'Invalid or expired OTP' });

    res.json({ message: 'OTP verified successfully ✅' });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Error verifying OTP ❌' });
  }
};

// ------------------- RESET PASSWORD -------------------
const resetPassword = async (req, res) => {
  try {
    const { email, code, newPassword } = req.body;

    const isValid = await verifyOTP(email, code, 'forgot');
    if (!isValid) return res.status(400).json({ message: 'Invalid or expired OTP' });

    const user = await User.findOne({ email });
    if (!user) return res.status(404).json({ message: 'User not found ❌' });

    const salt = await bcrypt.genSalt(10);
    user.passwordHash = await bcrypt.hash(newPassword, salt);
    await user.save();

    res.json({ message: 'Password reset successfully ✅' });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Error resetting password ❌' });
  }
};

module.exports = {
  registerUser,
  loginUser,
  sendOTPCode,
  verifyOTPCode,
  resetPassword,
};
