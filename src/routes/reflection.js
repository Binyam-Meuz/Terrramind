// routes/reflection.js
const express = require('express');
const fetch = require('node-fetch');
const Reflection = require('../models/Reflection');

const router = express.Router();

// Free LLM API endpoint (replace with your actual API endpoint)
const API_URL = "https://apifreellm.com/api/chat";

// System prompt for AI reflection (keeps the journal prompts clean and short)
const SYSTEM_PROMPT = `
You are a compassionate and caring therapist. Your job is to generate short, clear, and empathetic one-sentence prompts for users based on their mood.
`;

// 1️⃣ Generate 1-sentence journal prompt based on mood
router.post('/prompt', async (req, res) => {
    try {
        const { userId, mood } = req.body;
        if (!userId || !mood)
            return res.status(400).json({ error: 'userId and mood are required' });

        // Generate the journal prompt based on the user's mood
        const promptResponse = await fetch(API_URL, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
                message: SYSTEM_PROMPT + `\nUser mood: ${mood}\nGenerate a one-sentence journal prompt based on this mood.`
            })
        });

        const data = await promptResponse.json();
        const aiPrompt = data.response || "Please reflect on your current feelings.";

        // Save reflection with AI prompt (journalEntry empty by default)
        const reflection = await Reflection.create({ user: userId, mood, aiPrompt });

        res.json({ aiPrompt, reflectionId: reflection._id });
    } catch (error) {
        console.error(error);
        res.status(500).json({ error: 'Internal server error' });
    }
});

// 2️⃣ Submit journal entry → Save journal and mood to the database
router.post('/submit', async (req, res) => {
    try {
        const { reflectionId, journalEntry } = req.body;
        if (!reflectionId || !journalEntry)
            return res.status(400).json({ error: 'reflectionId and journalEntry are required' });

        const reflection = await Reflection.findById(reflectionId);
        if (!reflection) return res.status(404).json({ error: 'Reflection not found' });

        reflection.journalEntry = journalEntry;
        await reflection.save();

        res.json({ message: 'Journal saved successfully!' });
    } catch (error) {
        console.error(error);
        res.status(500).json({ error: 'Internal server error' });
    }
});

// 3️⃣ Get all reflections for a user
router.get('/saved', async (req, res) => {
    try {
        const { userId } = req.query;
        if (!userId) return res.status(400).json({ error: 'userId is required' });

        // Get all reflections for this user, sorted newest first
        const reflections = await Reflection.find({ user: userId })
            .select('aiPrompt journalEntry createdAt') // only return needed fields
            .sort({ createdAt: -1 });

        res.json(reflections);
    } catch (error) {
        console.error(error);
        res.status(500).json({ error: 'Internal server error' });
    }
});

// 4️⃣ Get a single reflection by ID
router.get('/:id', async (req, res) => {
    try {
        const { id } = req.params;
        const reflection = await Reflection.findById(id);
        if (!reflection) return res.status(404).json({ error: 'Reflection not found' });

        res.json(reflection);
    } catch (err) {
        console.error(err);
        res.status(500).json({ error: 'Internal server error' });
    }
});

module.exports = router;
