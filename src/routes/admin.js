const express = require('express');
const User = require('../models/User');

const router = express.Router();

// Middleware to check if requester is admin
async function checkAdmin(req, res, next) {
    try {
        const { userId } = req.body;
        if (!userId) return res.status(400).json({ error: 'userId is required' });

        const user = await User.findById(userId);
        if (!user) return res.status(404).json({ error: 'User not found' });

        if (user.role !== 'admin') return res.status(403).json({ error: 'Not authorized' });

        req.admin = user; // store admin for future use
        next();
    } catch (error) {
        console.error(error);
        res.status(500).json({ error: 'Internal server error' });
    }
}

// 1️⃣ Get all users (admin only)
router.get('/users', checkAdmin, async (req, res) => {
    try {
        const users = await User.find({}, '-passwordHash'); // exclude passwords
        res.json(users);
    } catch (error) {
        console.error(error);
        res.status(500).json({ error: 'Internal server error' });
    }
});

// 2️⃣ Ban or unban a user
router.post('/ban', checkAdmin, async (req, res) => {
    try {
        const { targetUserId, ban } = req.body;
        if (!targetUserId) return res.status(400).json({ error: 'targetUserId is required' });

        const targetUser = await User.findById(targetUserId);
        if (!targetUser) return res.status(404).json({ error: 'Target user not found' });

        targetUser.isBanned = ban === true; // set banned status
        await User.updateOne(
  { _id: targetUserId },
  { $set: { isBanned: ban } }
);


        res.json({ message: `User ${targetUser.email} is now ${targetUser.isBanned ? 'banned' : 'unbanned'}.` });

    } catch (error) {
        console.error(error);
        res.status(500).json({ error: 'Internal server error' });
    }
});

module.exports = router;
