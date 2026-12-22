const mongoose = require('mongoose');

const ballSchema = new mongoose.Schema(
    {
        matchId: {
            type: String,
            required: true,
            index: true
        },

        innings: {
            type: Number,
            required: true
        },

        seq: {
            type: Number,
            required: true
        },

        over: {
            type: Number,
            required: true
        },

        ball: {
            type: Number,
            required: true
        },

        batter: String,
        bowler: String,

        runs: {
            type: Number,
            default: 0
        },

        extras: {
            type: Number,
            default: 0
        },

        extraType: {
            type: String,
            enum: ['none', 'wide', 'no-ball', 'bye', 'leg-bye'],
            default: 'none'
        },

        isLegal: {
            type: Boolean,
            default: true
        },

        isWicket: {
            type: Boolean,
            default: false
        },

        wicketType: String,

        commentary: {
            type: String,
            default: ''
        }
    },
    {
        timestamps: true
    }
);

ballSchema.index(
    { matchId: 1, seq: 1 },
    { unique: true }
);
ballSchema.index({ matchId: 1, innings: 1, over: 1 });

module.exports = mongoose.model('Ball', ballSchema);
