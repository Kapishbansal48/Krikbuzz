const express = require('express');

const router = express.Router();

const {
    getMatches,
    getMatchById,
    getMatchBalls
} = require('../controllers/matchController');

// GET /api/matches
router.get('/', getMatches);

// GET /api/matches/:id/balls
router.get('/:id/balls', getMatchBalls);

// GET /api/matches/:id
router.get('/:id', getMatchById);

module.exports = router;
