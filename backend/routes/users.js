const router = require('express').Router();
const { protect } = require('../middleware/auth');
const User = require('../models/User');
const MessageRequest = require('../models/MessageRequest');
const { getIO } = require('../sockets/socketManager');

// Search users
router.get('/search', protect, async (req, res) => {
  try {
    const { q } = req.query;
    if (!q) return res.json({ success: true, users: [] });
    const users = await User.find({
      $and: [
        { _id: { $ne: req.user._id } },
        { $or: [{ username: { $regex: q, $options: 'i' } }, { fullName: { $regex: q, $options: 'i' } }] }
      ]
    }).select('username fullName profilePicture isOnline lastSeen statusMessage').limit(20);
    res.json({ success: true, users });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// Get user profile
router.get('/:id', protect, async (req, res) => {
  try {
    const user = await User.findById(req.params.id).select('-password -verifyToken -resetPasswordToken');
    if (!user) return res.status(404).json({ success: false, message: 'User not found' });
    res.json({ success: true, user });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// Update own profile
router.put('/profile/update', protect, async (req, res) => {
  try {
    const { fullName, username, bio, statusMessage, profilePicture, privacy } = req.body;
    const updated = await User.findByIdAndUpdate(req.user._id, { fullName, username, bio, statusMessage, profilePicture, privacy }, { new: true, runValidators: true }).select('-password');
    const io = getIO();
    if (io) io.emit('user:updated', { user: updated });
    res.json({ success: true, user: updated });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// Send message request
router.post('/request/:userId', protect, async (req, res) => {
  try {
    const { userId } = req.params;
    const existing = await MessageRequest.findOne({ from: req.user._id, to: userId });
    if (existing) return res.status(400).json({ success: false, message: 'Request already sent' });
    const request = await MessageRequest.create({ from: req.user._id, to: userId, message: req.body.message });
    const populated = await request.populate('from', 'username fullName profilePicture');
    res.status(201).json({ success: true, request: populated });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// Get incoming requests
router.get('/requests/incoming', protect, async (req, res) => {
  try {
    const requests = await MessageRequest.find({ to: req.user._id, status: 'pending' })
      .populate('from', 'username fullName profilePicture isOnline');
    res.json({ success: true, requests });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// Handle request
router.put('/request/:requestId', protect, async (req, res) => {
  try {
    const { action } = req.body; // accept | decline | block
    const request = await MessageRequest.findOne({ _id: req.params.requestId, to: req.user._id });
    if (!request) return res.status(404).json({ success: false, message: 'Request not found' });
    request.status = action === 'accept' ? 'accepted' : action === 'block' ? 'blocked' : 'declined';
    await request.save();
    if (action === 'block') {
      await User.findByIdAndUpdate(req.user._id, { $addToSet: { blockedUsers: request.from } });
    }
    res.json({ success: true, request });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

module.exports = router;
