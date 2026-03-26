const Message = require('../models/Message');
const Conversation = require('../models/Conversation');
const { getRedis } = require('../config/redis');
const { getIO } = require('../sockets/socketManager');

exports.getMessages = async (req, res) => {
  try {
    const { conversationId } = req.params;
    const page = parseInt(req.query.page) || 1;
    const limit = parseInt(req.query.limit) || 30;
    const skip = (page - 1) * limit;
    const conv = await Conversation.findOne({ _id: conversationId, participants: req.user._id });
    if (!conv) return res.status(403).json({ success: false, message: 'Unauthorized' });
    const messages = await Message.find({ conversation: conversationId, isDeleted: false, deletedFor: { $ne: req.user._id } })
      .populate('sender', 'username fullName profilePicture')
      .populate('replyTo', 'content sender type mediaUrl')
      .sort({ createdAt: -1 }).skip(skip).limit(limit).lean();
    res.json({ success: true, messages: messages.reverse(), page, hasMore: messages.length === limit });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

exports.sendMessage = async (req, res) => {
  try {
    const { conversationId, content, type, mediaUrl, mediaMetadata, replyTo } = req.body;
    const conv = await Conversation.findOne({ _id: conversationId, participants: req.user._id });
    if (!conv) return res.status(403).json({ success: false, message: 'Unauthorized' });
    const message = await Message.create({ conversation: conversationId, sender: req.user._id, content, type: type || 'text', mediaUrl, mediaMetadata, replyTo });
    await Conversation.findByIdAndUpdate(conversationId, { lastMessage: message._id, lastActivity: new Date() });
    const populated = await message.populate([{ path: 'sender', select: 'username fullName profilePicture' }, { path: 'replyTo', select: 'content sender' }]);
    // Emit via Redis pub/sub for scaling
    const redis = getRedis();
    if (redis) redis.publish('new_message', JSON.stringify({ conversationId, message: populated }));
    res.status(201).json({ success: true, message: populated });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

exports.editMessage = async (req, res) => {
  try {
    const msg = await Message.findOne({ _id: req.params.id, sender: req.user._id });
    if (!msg) return res.status(404).json({ success: false, message: 'Message not found' });
    msg.content = req.body.content; msg.isEdited = true; msg.editedAt = new Date();
    await msg.save();
    res.json({ success: true, message: msg });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

exports.deleteMessage = async (req, res) => {
  try {
    const { deleteFor } = req.body;
    const msg = await Message.findById(req.params.id);
    if (!msg) return res.status(404).json({ success: false, message: 'Message not found' });
    if (deleteFor === 'everyone' && msg.sender.toString() === req.user._id.toString()) {
      msg.isDeleted = true;
      msg.content = 'This message was deleted';
    } else {
      if (!msg.deletedFor.includes(req.user._id)) msg.deletedFor.push(req.user._id);
    }
    await msg.save();
    const io = getIO();
    if (deleteFor === 'everyone' && io) {
      io.to(`conv:${msg.conversation}`).emit('message:deleted', { conversationId: msg.conversation.toString(), messageId: msg._id.toString(), everyone: true });
    }
    res.json({ success: true, message: 'Message deleted' });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

exports.reactToMessage = async (req, res) => {
  try {
    const { emoji } = req.body;
    const msg = await Message.findById(req.params.id);
    if (!msg) return res.status(404).json({ success: false, message: 'Message not found' });
    const existing = msg.reactions.findIndex(r => r.user.toString() === req.user._id.toString() && r.emoji === emoji);
    if (existing >= 0) msg.reactions.splice(existing, 1);
    else msg.reactions.push({ user: req.user._id, emoji });
    await msg.save();
    res.json({ success: true, reactions: msg.reactions });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

exports.markAsRead = async (req, res) => {
  try {
    const { conversationId } = req.params;
    await Message.updateMany(
      { conversation: conversationId, sender: { $ne: req.user._id }, readBy: { $ne: req.user._id } },
      { $addToSet: { readBy: req.user._id }, $set: { status: 'read' } }
    );
    res.json({ success: true });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

exports.searchMessages = async (req, res) => {
  try {
    const { q } = req.query;
    if (!q) return res.json({ success: true, results: [] });
    const userConvs = await Conversation.find({ participants: req.user._id }).select('_id');
    const convIds = userConvs.map(c => c._id);
    const results = await Message.find({ conversation: { $in: convIds }, content: { $regex: q, $options: 'i' }, isDeleted: false })
      .populate('sender', 'username fullName profilePicture')
      .populate('conversation', 'groupName participants isGroup')
      .limit(20).lean();
    res.json({ success: true, results });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};
