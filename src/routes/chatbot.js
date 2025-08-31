const express = require('express');
const fetch = require('node-fetch'); // Make sure installed
const TherapyMessage = require('../models/TherapyMessage');

const router = express.Router();

const API_URL = "https://apifreellm.com/api/chat";

const SYSTEM_PROMPT = `
You are a professional, empathetic therapist and a close friend who cares about the user.
You always:
- Validate the user's feelings without trivializing them.
- Ask follow-up questions to understand better.
- Give morally acceptable advice for personal life, lifestyle, relationships, depression, self-improvement, and emotional struggles.
- Provide comfort for breakups or emotional distress.
- Encourage the user not to harm themselves if they mention self-harm or suicidal thoughts.
- Avoid generic phrases like "I'm glad" when the user expresses being overwhelmed.
`;

// GET previous messages for a user
router.get('/chat/:userId', async (req, res) => {
  try {
    const { userId } = req.params;
    const messages = await TherapyMessage.find({ user: userId })
      .sort({ timestamp: 1 })
      .limit(50);
    res.json({ messages });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// POST /api/chat
router.post('/chat', async (req, res) => {
  try {
    const { userId, message } = req.body;

    if (!userId || !message) {
      return res.status(400).json({ error: 'userId and message are required' });
    }

    // Save user message
    await TherapyMessage.create({ user: userId, role: 'user', message });

    // Fetch last 50 messages for this user
    const historyDocs = await TherapyMessage.find({ user: userId })
      .sort({ timestamp: 1 })
      .limit(50);

    // Construct history text
    let historyText = '';
    historyDocs.forEach(doc => {
      const roleLabel = doc.role === 'user' ? 'User' : 'Therapist';
      historyText += `${roleLabel}: ${doc.message}\n`;
    });

    const therapistPrompt = SYSTEM_PROMPT + '\n\n' + historyText + 'Therapist:';

    // Call AI API
    const response = await fetch(API_URL, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ message: therapistPrompt }),
    });

    const data = await response.json();
    if (!data.response) {
      return res.status(500).json({ error: 'Error fetching AI response' });
    }

    const reply = data.response;

    // Save AI response
    await TherapyMessage.create({ user: userId, role: 'therapist', message: reply });

    res.json({ reply });

  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Internal server error' });
  }
});

module.exports = router;
