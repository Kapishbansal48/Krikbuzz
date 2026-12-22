const express = require('express');
const router = express.Router({ mergeParams: true });

const { protect } = require('../middleware/authMiddleware');

const {
    createPrediction,
    getLeaderboard
} = require('../controllers/predictionController');

// Get match leaderboard
router.get('/leaderboard', getLeaderboard);

// Submit prediction
router.post('/predictions', protect, createPrediction);

module.exports = router;