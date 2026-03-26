const mongoose = require('mongoose');

const messageRequestSchema = new mongoose.Schema({
  from: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  to: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  status: { type: String, enum: ['pending', 'accepted', 'declined', 'blocked'], default: 'pending' },
  message: { type: String, default: 'Hi! I\'d like to connect with you.' },
}, { timestamps: true });

messageRequestSchema.index({ from: 1, to: 1 }, { unique: true });

module.exports = mongoose.model('MessageRequest', messageRequestSchema);
