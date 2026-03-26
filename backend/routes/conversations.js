const router = require('express').Router();
const { protect } = require('../middleware/auth');
const Conversation = require('../models/Conversation');
const Message = require('../models/Message');
const User = require('../models/User');

// Get all conversations for current user
router.get('/', protect, async (req, res) => {
  try {
    const convs = await Conversation.find({ participants: req.user._id, archivedBy: { $ne: req.user._id } })
      .populate('participants', 'username fullName profilePicture isOnline lastSeen')
      .populate({ path: 'lastMessage', populate: { path: 'sender', select: 'username fullName' } })
      .sort({ lastActivity: -1 });
    res.json({ success: true, conversations: convs });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// Create or get DM conversation
router.post('/dm/:userId', protect, async (req, res) => {
  try {
    const { userId } = req.params;
    let conv = await Conversation.findOne({ isGroup: false, participants: { $all: [req.user._id, userId], $size: 2 } })
      .populate('participants', 'username fullName profilePicture isOnline lastSeen');
    if (!conv) {
      conv = await Conversation.create({ participants: [req.user._id, userId], isGroup: false });
      conv = await conv.populate('participants', 'username fullName profilePicture isOnline lastSeen');
    }
    res.json({ success: true, conversation: conv });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// Create group
router.post('/group', protect, async (req, res) => {
  try {
    const { name, members, description, avatar } = req.body;
    if (!members || members.length < 2) return res.status(400).json({ success: false, message: 'Need at least 2 members' });
    const allMembers = [...new Set([req.user._id.toString(), ...members])];
    const conv = await Conversation.create({ participants: allMembers, isGroup: true, groupName: name, groupDescription: description || '', groupAvatar: avatar || '', admins: [req.user._id], createdBy: req.user._id });
    const populated = await conv.populate('participants', 'username fullName profilePicture isOnline');
    // Create system message
    await Message.create({ conversation: conv._id, sender: req.user._id, content: `${req.user.fullName} created the group "${name}"`, type: 'text' });
    res.status(201).json({ success: true, conversation: populated });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// Pin message in conversation
router.put('/:id/pin/:messageId', protect, async (req, res) => {
  try {
    const conv = await Conversation.findOne({ _id: req.params.id, participants: req.user._id });
    if (!conv) return res.status(403).json({ success: false, message: 'Unauthorized' });
    const idx = conv.pinnedMessages.indexOf(req.params.messageId);
    if (idx >= 0) conv.pinnedMessages.splice(idx, 1);
    else conv.pinnedMessages.push(req.params.messageId);
    await conv.save();
    res.json({ success: true, pinnedMessages: conv.pinnedMessages });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// Archive / unarchive
router.put('/:id/archive', protect, async (req, res) => {
  try {
    const conv = await Conversation.findOne({ _id: req.params.id, participants: req.user._id });
    if (!conv) return res.status(403).json({ success: false, message: 'Unauthorized' });
    const idx = conv.archivedBy.indexOf(req.user._id);
    if (idx >= 0) conv.archivedBy.splice(idx, 1);
    else conv.archivedBy.push(req.user._id);
    await conv.save();
    res.json({ success: true });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

module.exports = router;
