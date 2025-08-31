const mongoose = require('mongoose');

const messageSchema = new mongoose.Schema({
  group: { type: mongoose.Schema.Types.ObjectId, ref: 'Group', required: true },
  sender: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  senderAlias: { type: String, required: true },
  text: String,
  media: String, // base64 or URL
  deletedFor: [{ type: mongoose.Schema.Types.ObjectId, ref: 'User' }], // hidden for these users
}, { timestamps: true });

module.exports = mongoose.model('Message', messageSchema);
