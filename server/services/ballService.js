const mongoose = require('mongoose');

const Match = require('../models/Match');
const Ball = require('../models/Ball');

const { broadcastBall } = require('../websocket/socketServer');
const { scorePredictions } = require('./predictionService');
const { generateAndSaveCommentary } = require('./aiService');

const saveBall = async (matchId, delivery) => {

    const session = await mongoose.startSession();

    let savedBall;
    let completedOver = false;
    let innings;

    try {
        await session.withTransaction(async () => {

            // Find match inside transaction
            const match = await Match.findOne({ matchId }).session(session);

            if (!match) {
                throw new Error('Match not found');
            }

            // Generate next sequence number
            const seq = match.lastSeq + 1;

            innings = match.currentInnings;

            const totalRuns = delivery.runs + delivery.extras;

            // Create ball inside transaction
            const [ball] = await Ball.create([{
                matchId,
                innings,
                seq,
                over: Math.floor(match.legalBalls / 6),
                ball: (match.legalBalls % 6) + 1,
                batter: delivery.batter,
                bowler: delivery.bowler,
                runs: delivery.runs,
                extras: delivery.extras,
                extraType: delivery.extraType,
                isLegal: delivery.isLegal,
                isWicket: delivery.isWicket,
                wicketType: delivery.wicketType || null,
                commentary: delivery.commentary || ''
            }], { session });

            // Atomically update scoreboard
            const result = await Match.updateOne(
                {
                    _id: match._id,
                    lastSeq: match.lastSeq
                },
                {
                    $inc: {
                        runs: totalRuns,
                        wickets: delivery.isWicket ? 1 : 0,
                        legalBalls: delivery.isLegal ? 1 : 0,
                        lastSeq: 1
                    }
                },
                { session }
            );

            if (result.modifiedCount !== 1) {
                throw new Error('Concurrent match update detected');
            }

            savedBall = ball;

            completedOver =
                delivery.isLegal &&
                (match.legalBalls + 1) % 6 === 0;
        });

        // Transaction committed successfully.
        // Only now broadcast to connected fans.
        broadcastBall(matchId, savedBall);

        // Generate AI commentary without blocking live delivery.
        generateAndSaveCommentary(savedBall).catch(error => {
            console.error('Commentary generation failed:', error.message);
        });

        // Score predictions after the over completes.
        if (completedOver) {
            scorePredictions(
                matchId,
                innings,
                Math.floor(savedBall.over)
            ).catch(error => {
                console.error(
                    'Failed to score predictions for completed over:',
                    error.message
                );
            });
        }

        return savedBall;

    } catch (error) {
        console.error('Save ball error:', error.message);
        throw error;

    } finally {
        await session.endSession();
    }
};

module.exports = { saveBall };