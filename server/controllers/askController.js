const Match = require('../models/Match');
const Ball = require('../models/Ball');
const { answerMatchQuestion } = require('../services/aiService');

const askMatch = async (req, res) => {
    try {
        const { id } = req.params;
        const { question } = req.body;

        // Validate question
        if (
            typeof question !== 'string' ||
            !question.trim() ||
            question.trim().length > 500
        ) {
            return res.status(400).json({
                message: 'Please provide a valid question (maximum 500 characters).'
            });
        }

        // Find match
        const match = await Match.findOne({ matchId: id });

        if (!match) {
            return res.status(404).json({
                message: 'Match not found.'
            });
        }

        // Calculate scoreboard information
        const legalBalls = match.legalBalls || 0;
        const runs = match.runs || 0;

        const completedOvers = Math.floor(legalBalls / 6);
        const remainingBalls = legalBalls % 6;

        const runRate = legalBalls === 0
            ? 0
            : Number((runs / (legalBalls / 6)).toFixed(2));

        // Fetch latest 30 deliveries
        const recentBalls = await Ball.find({
            matchId: id,
            innings: match.currentInnings
        })
            .sort({ seq: -1 })
            .limit(30)
            .select(
                'seq over ball batter bowler runs extras extraType isWicket wicketType'
            )
            .lean();

        recentBalls.reverse();

        // Build factual context
        const matchContext = {
            matchId: match.matchId,
            team1: match.team1,
            team2: match.team2,
            status: match.status,
            innings: match.currentInnings,
            battingTeam: match.battingTeam,
            bowlingTeam: match.bowlingTeam,
            score: {
                runs,
                wickets: match.wickets || 0,
                overs: `${completedOvers}.${remainingBalls}`,
                legalBalls,
                runRate
            },
            target: match.target || null,
            recentBalls
        };

        // Ask AI using database context only
        const answer = await answerMatchQuestion(
            question.trim(),
            matchContext
        );

        return res.status(200).json({
            answer
        });

    } catch (error) {
        console.error('Ask Match Controller Error:', error.message);

        return res.status(500).json({
            message: error.message || 'Unable to answer your question.'
        });
    }
};

module.exports = { askMatch };