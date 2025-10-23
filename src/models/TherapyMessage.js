const mongoose = require('mongoose');

// Define the schema for therapy chat messages
const TherapyMessageSchema = new mongoose.Schema(
  {
    user: {
      type: String, // <-- changed from ObjectId to String
      required: false,
    },
    role: {
      type: String,
      enum: ['user', 'therapist'], // Only two valid roles
      required: true,
    },
    message: {
      type: String,
      required: true,
      trim: true, // Removes extra spaces
    },
    timestamp: {
      type: Date,
      default: Date.now, // Auto-assign current date/time
    },
  },
  {
    timestamps: true, // Adds createdAt and updatedAt automatically
  }
);

module.exports = mongoose.model('TherapyMessage', TherapyMessageSchema);
