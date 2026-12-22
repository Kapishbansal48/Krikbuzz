const Match = require('../models/Match');
const Ball = require('../models/Ball');
const { calculateScore } = require('../utils/scoreUtils');

// GET ALL MATCHES
const getMatches = async (req, res) => {
    try {
        const matches = await Match.find().sort({
            createdAt: -1
        });

        return res.status(200).json({
            matches
        });

    } catch (error) {
        console.error('Get matches error:', error.message);

        return res.status(500).json({
            message: 'Failed to fetch matches'
        });
    }
};

// GET SINGLE MATCH
const getMatchById = async (req, res) => {
    try {
        const match = await Match.findOne({
            matchId: req.params.id
        });

        // First check whether the match exists
        if (!match) {
            return res.status(404).json({
                message: 'Match not found'
            });
        }

        // Calculate score only when match exists
        const score = calculateScore(match);

        return res.status(200).json({
            match,
            score
        });

    } catch (error) {
        console.error('Get match error:', error);

        return res.status(500).json({
            message: 'Failed to fetch match'
        });
    }
};

// GET BALLS AFTER A PARTICULAR SEQUENCE
const getMatchBalls = async (req, res) => {
    try {
        const { id } = req.params;

        const since = Number(req.query.since ?? 0);

        if (
            !Number.isSafeInteger(since) ||
            since < 0
        ) {
            return res.status(400).json({
                message: 'Invalid sequence number'
            });
        }

        const match = await Match.findOne({
            matchId: id
        });

        if (!match) {
            return res.status(404).json({
                message: 'Match not found'
            });
        }

        const balls = await Ball.find({
            matchId: id,
            seq: { $gt: since }
        })
        .sort({ seq: 1 })
        .lean();

        return res.status(200).json({
            balls
        });

    } catch (error) {
        console.error('Get balls error:', error.message);

        return res.status(500).json({
            message: 'Failed to fetch balls'
        });
    }
};

module.exports = {
    getMatches,
    getMatchById,
    getMatchBalls
};
