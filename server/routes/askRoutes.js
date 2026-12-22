const express = require('express');
const router = express.Router({ mergeParams: true });

const { protect } = require('../middleware/authMiddleware');
const askRateLimit = require('../middleware/askRateLimit');
const { askMatch } = require('../controllers/askController');

router.post('/', protect, askRateLimit, askMatch);

module.exports = router;