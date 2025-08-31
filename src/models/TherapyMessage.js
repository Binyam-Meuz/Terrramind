const mongoose = require('mongoose');

const TherapyMessageSchema = new mongoose.Schema({
  user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: false },
  role: { type: String, enum: ['user', 'therapist'], required: true },
  message: { type: String, required: true },
  timestamp: { type: Date, default: Date.now },
});

module.exports = mongoose.model('TherapyMessage', TherapyMessageSchema);
