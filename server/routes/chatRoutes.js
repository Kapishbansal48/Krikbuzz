const express = require('express');
const router = express.Router({ mergeParams: true });

const { protect } = require('../middleware/authMiddleware');
const chatRateLimit = require('../middleware/chatRateLimit');

const {
    sendMessage,
    getChatMessages
} = require('../controllers/chatController');

router.get('/', getChatMessages);
// Send a message with authentication and rate limiting
router.post('/', protect, chatRateLimit, sendMessage);

module.exports = router;