const mongoose = require('mongoose');

const ReflectionSchema = new mongoose.Schema({
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    mood: { type: String, required: true },
    journalEntry: { type: String, required: false }, // Make journalEntry optional initially
    timestamp: { type: Date, default: Date.now },
});

module.exports = mongoose.model('Reflection', ReflectionSchema);
