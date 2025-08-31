const express = require('express');
const router = express.Router();
const User = require('../models/User');
const Group = require('../models/Group');
const GroupMessage = require('../models/GroupMessage');

// ---------------------------
// 0️⃣ Get all groups
// ---------------------------
router.get('/', async (req, res) => {
  try {
    const groups = await Group.find().select('_id name description'); // include fields you need
    res.json(groups);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// ---------------------------
// 1️⃣ Send message
// ---------------------------
router.post('/message', async (req, res) => {
  try {
    const { userId, groupId, content, media } = req.body;
    if (!userId || !groupId || (!content && (!media || media.length === 0))) 
      return res.status(400).json({ error: 'Message content or media required' });

    const user = await User.findById(userId);
    if (!user || user.isBanned) return res.status(403).json({ error: 'User banned or not found' });

    const group = await Group.findById(groupId);
    if (!group) return res.status(404).json({ error: 'Group not found' });

    const fakeName = `User${user._id.toString().slice(-4)}`; // simple anonymous display

    const message = await GroupMessage.create({
      group: groupId,
      user: userId,
      displayName: fakeName,
      content,
      media
    });

    res.json({ message: 'Message sent', displayName: fakeName, messageId: message._id });

  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// ---------------------------
// 2️⃣ Get all messages in a group
// ---------------------------
router.get('/:groupId/messages', async (req, res) => {
  try {
    const { groupId } = req.params;
    const messages = await GroupMessage.find({ group: groupId })
      .select('displayName content media reported createdAt')
      .sort({ createdAt: 1 });
    res.json(messages);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// ---------------------------
// 3️⃣ Delete a message
// ---------------------------
router.delete('/message/:messageId', async (req, res) => {
  try {
    const { messageId } = req.params;
    const { userId } = req.body; // who is trying to delete

    const message = await GroupMessage.findById(messageId);
    if (!message) return res.status(404).json({ error: 'Message not found' });

    const user = await User.findById(userId);
    if (!user) return res.status(403).json({ error: 'User not found or banned' });

    // Users can delete their own message or admin can delete anyone
    if (user.role !== 'admin' && message.user.toString() !== userId) {
      return res.status(403).json({ error: 'Not authorized to delete this message' });
    }

    await GroupMessage.findByIdAndDelete(messageId);
    res.json({ message: 'Message deleted successfully' });

  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// ---------------------------
// 4️⃣ Report a message
// ---------------------------
router.post('/report/:messageId', async (req, res) => {
  try {
    const { messageId } = req.params;
    const message = await GroupMessage.findById(messageId);
    if (!message) return res.status(404).json({ error: 'Message not found' });

    message.reported = true;
    await message.save();
    res.json({ message: 'Message reported to admin' });

  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Internal server error' });
  }
});

module.exports = router;
