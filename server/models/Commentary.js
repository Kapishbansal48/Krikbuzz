const mongoose = require('mongoose');

const commentarySchema = new mongoose.Schema(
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

        text: {
            type: String,
            default: ''
        },

        status: {
            type: String,
            enum: ['pending', 'completed', 'failed'],
            default: 'pending'
        }
    },
    {
        timestamps: true
    }
);

commentarySchema.index(
    { matchId: 1, seq: 1 },
    { unique: true }
);

module.exports = mongoose.model(
    'Commentary',
    commentarySchema
);
