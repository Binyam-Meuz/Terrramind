// src/models/EmailCode.js
const mongoose = require('mongoose');

const emailCodeSchema = new mongoose.Schema({
  email: { type: String, required: true },
  codeHash: { type: String, required: true }, // hashed OTP code
  purpose: { type: String, enum: ['forgot', 'verify'], required: true },
  expiresAt: { type: Date, required: true },
  used: { type: Boolean, default: false }
}, { timestamps: true });

module.exports = mongoose.model('EmailCode', emailCodeSchema);
