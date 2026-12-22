const mongoose = require('mongoose');

const Ball = require('../models/Ball');
const Prediction = require('../models/Prediction');
const User = require('../models/User');

const getBucketIndex = (runs) => {
    if (runs <= 5) return 0;
    if (runs <= 10) return 1;
    return 2;
};

const scorePredictions = async (matchId, innings, over) => {
    const session = await mongoose.startSession();

    try {
        await session.withTransaction(async () => {

            // Get deliveries from the completed over
            const balls = await Ball.find({
                matchId,
                innings,
                over
            }).session(session);

            const totalRuns = balls.reduce(
                (total, ball) => total + ball.runs + ball.extras,
                0
            );

            const actualBucketIndex = getBucketIndex(totalRuns);

            // Get unscored predictions
            const predictions = await Prediction.find({
                matchId,
                innings,
                over,
                scored: false
            }).session(session);

            for (const prediction of predictions) {

                const predictedBucketIndex =
                    ['0-5', '6-10', '11+'].indexOf(prediction.bucket);

                let points = 0;

                if (predictedBucketIndex === actualBucketIndex) {
                    points = 10;
                } else if (
                    Math.abs(predictedBucketIndex - actualBucketIndex) === 1
                ) {
                    points = 3;
                }

                // Atomically claim this prediction
                const result = await Prediction.updateOne(
                    {
                        _id: prediction._id,
                        scored: false
                    },
                    {
                        $set: {
                            scored: true,
                            pointsAwarded: points
                        }
                    },
                    { session }
                );

                // Reward only if this operation claimed it
                if (result.modifiedCount === 1 && points > 0) {
                    await User.updateOne(
                        { _id: prediction.userId },
                        { $inc: { points } },
                        { session }
                    );
                }
            }
        });

        console.log(
            `Predictions scored for over ${over} successfully.`
        );

    } catch (error) {
        console.error('Prediction scoring error:', error.message);
        throw error;

    } finally {
        await session.endSession();
    }
};

module.exports = { scorePredictions };
