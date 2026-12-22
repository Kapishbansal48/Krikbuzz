const mongoose = require('mongoose');

const matchSchema = new mongoose.Schema(
    {
        matchId: {
            type: String,
            required: true,
            unique: true,
            index: true
        },

        team1: {
            name: { type: String, required: true },
            shortName: { type: String, required: true }
        },

        team2: {
            name: { type: String, required: true },
            shortName: { type: String, required: true }
        },

        status: {
            type: String,
            enum: ['upcoming', 'live', 'completed'],
            default: 'upcoming'
        },

        currentInnings: {
            type: Number,
            default: 1
        },

        battingTeam: String,
        bowlingTeam: String,

        runs: {
            type: Number,
            default: 0
        },

        wickets: {
            type: Number,
            default: 0
        },

        legalBalls: {
            type: Number,
            default: 0
        },

        target: Number,

        lastSeq: {
            type: Number,
            default: 0
        }
    },
    {
        timestamps: true
    }
);

module.exports = mongoose.model('Match', matchSchema);
