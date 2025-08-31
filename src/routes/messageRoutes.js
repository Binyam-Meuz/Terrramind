const express = require('express');
const router = express.Router();
const Message = require('../models/Message');
const Report = require('../models/Report');
const User = require('../models/User');
const Group = require('../models/Group');

// ✅ Send message to group
router.post('/:groupId/messages', async (req, res) => {
  try {
    const { userId, content, mediaUrl } = req.body;

    const user = await User.findById(userId);
    if (!user) return res.status(404).json({ error: 'User not found' });

    const group = await Group.findById(req.params.groupId);
    if (!group) return res.status(404).json({ error: 'Group not found' });

    const message = new Message({
      group: group._id,
      sender: user._id,
      alias: user.alias, // user’s fake name
      content,
      mediaUrl
    });

    await message.save();
    res.status(201).json(message);
  } catch (error) {
    res.status(500).json({ error: 'Failed to send message' });
  }
});

// ✅ Delete message
router.delete('/:id', async (req, res) => {
  try {
    const { userId, isAdmin } = req.body; // `isAdmin` flag comes from auth later
    const message = await Message.findById(req.params.id);

    if (!message) return res.status(404).json({ error: 'Message not found' });

    if (isAdmin) {
      // admin can delete for everyone
      await Message.findByIdAndDelete(req.params.id);
      return res.json({ success: true, msg: 'Message deleted by admin' });
    }

    if (message.sender.toString() === userId) {
      // sender can delete for everyone
      await Message.findByIdAndDelete(req.params.id);
      return res.json({ success: true, msg: 'Message deleted by sender' });
    }

    // Otherwise → delete only for this user
    if (!message.deletedFor.includes(userId)) {
      message.deletedFor.push(userId);
      await message.save();
    }

    res.json({ success: true, msg: 'Message deleted for this user' });
  } catch (error) {
    res.status(500).json({ error: 'Failed to delete message' });
  }
});

// ✅ Report message
router.post('/:id/report', async (req, res) => {
  try {
    const { userId, reason } = req.body;

    const report = new Report({
      message: req.params.id,
      reportedBy: userId,
      reason
    });

    await report.save();
    res.status(201).json({ success: true, msg: 'Message reported', report });
  } catch (error) {
    res.status(500).json({ error: 'Failed to report message' });
  }
});

module.exports = router;
