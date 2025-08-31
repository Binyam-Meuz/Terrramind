// src/auth/register.js
const bcrypt = require('bcrypt');
const jwt = require('jsonwebtoken');
const User = require('../models/User');
const Group = require('../models/Group');

const register = async (req, res) => {
  try {
    const { email, password } = req.body;

    // Check if email already exists
    const existing = await User.findOne({ email });
    if (existing) return res.status(400).json({ message: 'Email already registered' });

    // Hash password
    const passwordHash = await bcrypt.hash(password, 10);

    // Get all groups to auto-join
    const groups = await Group.find({}, '_id'); // only _id needed
    const mutedGroups = []; // empty initially

    // Create user
    const newUser = await User.create({
      email,
      passwordHash,
      role: 'user',
      mutedGroups,
      isBanned: false,
      joinedGroups: groups.map(g => g._id), // store group ids
    });

    // Generate JWT
    const token = jwt.sign({ id: newUser._id, role: newUser.role }, process.env.JWT_SECRET, { expiresIn: '7d' });

    res.status(201).json({
      message: 'User registered successfully ✅',
      token,
      user: {
        email: newUser.email,
        role: newUser.role,
        mutedGroups: newUser.mutedGroups,
        joinedGroups: newUser.joinedGroups,
      }
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Server error' });
  }
};

module.exports = register;
