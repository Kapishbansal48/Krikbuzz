const Commentary = require('../models/Commentary');
const Match = require('../models/Match');

const getCommentaries = async (req, res) => {
    try {
        const { id } = req.params;

        const match = await Match.findOne({ matchId: id });

        if (!match) {
            return res.status(404).json({
                message: 'Match not found'
            });
        }

        const commentaries = await Commentary.find({
            matchId: id
        })
            .sort({ seq: -1 })
            .limit(50)
            .select('seq innings text status -_id');

        return res.status(200).json({
            commentaries: commentaries.reverse()
        });

    } catch (error) {
        console.error('Get commentary error:', error.message);

        return res.status(500).json({
            message: 'Failed to fetch commentary'
        });
    }
};

module.exports = { getCommentaries };