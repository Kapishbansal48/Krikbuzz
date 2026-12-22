const Match = require('../models/Match');
const Ball = require('../models/Ball');
const Prediction = require('../models/Prediction');

const createPrediction = async (req, res) => {
    try {
        const { innings, over, bucket } = req.body;
        const { id } = req.params;

        // Validate input
        const validBuckets = ['0-5', '6-10', '11+'];

        if (
            !Number.isInteger(innings) ||
            !Number.isInteger(over) ||
            !validBuckets.includes(bucket)
        ) {
            return res.status(400).json({
                message: 'Invalid prediction data'
            });
        }

        // Find match
        const match = await Match.findOne({ matchId: id });

        if (!match) {
            return res.status(404).json({
                message: 'Match not found'
            });
        }

        if (match.status !== 'live') {
            return res.status(400).json({
                message: 'Predictions are only allowed during live matches'
            });
        }

        if (innings !== match.currentInnings) {
            return res.status(400).json({
                message: 'Invalid innings'
            });
        }

        // Determine the current over index (zero-based)
        const currentOver = Math.floor(match.legalBalls / 6);

        // Check whether a delivery has already started this over
        const currentOverStarted = await Ball.exists({
            matchId: id,
            innings,
            over: currentOver
        });

        // If the current over has started, predict the next over.
        // Otherwise, predict the current over.
        const upcomingOver = currentOverStarted
            ? currentOver + 1
            : currentOver;

        // Validate requested prediction over
        if (over !== upcomingOver) {
            return res.status(400).json({
                message: `You can only predict for over ${upcomingOver}`
            });
        }

        // if (overStarted) {
        //     return res.status(400).json({
        //         message: 'Predictions are locked because the over has started'
        //     });
        // }

        // Create prediction
        const prediction = await Prediction.create({
            matchId: id,
            userId: req.user._id,
            innings,
            over,
            bucket
        });

        return res.status(201).json({
            message: 'Prediction submitted successfully',
            prediction
        });

    } catch (error) {

        // One prediction per user per over
        if (error.code === 11000) {
            return res.status(409).json({
                message: 'You have already predicted for this over'
            });
        }

        console.error('Prediction error:', error.message);

        return res.status(500).json({
            message: 'Failed to submit prediction'
        });
    }
};

const getLeaderboard = async (req, res) => {
    try {
        const { id } = req.params;

        const match = await Match.findOne({ matchId: id });

        if (!id || typeof id !== 'string') {
            return res.status(400).json({
                message: 'Invalid match ID'
            });
        }

        if (!match) {
            return res.status(404).json({
                message: 'Match not found'
            });
        }

        const leaderboard = await Prediction.aggregate([
    {
        $match: {
            matchId: id,
            scored: true
        }
    },
    {
        $group: {
            _id: '$userId',
            points: { $sum: '$pointsAwarded' }
        }
    },
    {
        $sort: {
            points: -1,
            _id: 1
        }
    },
    {
        $limit: 100
    },
    {
        $lookup: {
            from: 'users',
            localField: '_id',
            foreignField: '_id',
            as: 'user'
        }
    },
    {
        $unwind: '$user'
    },
    {
        $project: {
            _id: 0,
            userId: '$_id',
            name: '$user.name',
            points: 1
        }
    }
]);

        return res.status(200).json({ leaderboard });

    } catch (error) {
        console.error('Leaderboard error:', error.message);

        return res.status(500).json({
            message: 'Failed to fetch leaderboard'
        });
    }
};

module.exports = { createPrediction, getLeaderboard };
