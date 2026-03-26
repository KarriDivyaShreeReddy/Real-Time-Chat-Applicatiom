const router = require('express').Router();
const { protect } = require('../middleware/auth');
const Call = require('../models/Call');

router.get('/history', protect, async (req, res) => {
  try {
    const calls = await Call.find({ $or: [{ caller: req.user._id }, { receiver: req.user._id }] })
      .populate('caller receiver', 'username fullName profilePicture')
      .sort({ createdAt: -1 }).limit(50);
    res.json({ success: true, calls });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

router.post('/initiate', protect, async (req, res) => {
  try {
    const { receiverId, type } = req.body;
    const call = await Call.create({ caller: req.user._id, receiver: receiverId, type });
    res.status(201).json({ success: true, call });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

router.put('/:id/end', protect, async (req, res) => {
  try {
    const call = await Call.findById(req.params.id);
    if (!call) return res.status(404).json({ success: false, message: 'Call not found' });
    call.status = req.body.status || 'ended';
    call.endedAt = new Date();
    if (call.startedAt) call.duration = Math.floor((call.endedAt - call.startedAt) / 1000);
    await call.save();
    res.json({ success: true, call });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

module.exports = router;
