const router = require('express').Router();
const { protect } = require('../middleware/auth');
const { getMessages, sendMessage, editMessage, deleteMessage, reactToMessage, markAsRead, searchMessages } = require('../controllers/messageController');

router.get('/search', protect, searchMessages);
router.get('/:conversationId', protect, getMessages);
router.post('/', protect, sendMessage);
router.put('/:id', protect, editMessage);
router.delete('/:id', protect, deleteMessage);
router.post('/:id/react', protect, reactToMessage);
router.put('/:conversationId/read', protect, markAsRead);

module.exports = router;
