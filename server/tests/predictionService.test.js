jest.mock('mongoose', () => ({
    startSession: jest.fn()
}));

jest.mock('../models/Ball', () => ({
    find: jest.fn()
}));

jest.mock('../models/Prediction', () => ({
    find: jest.fn(),
    updateOne: jest.fn()
}));

jest.mock('../models/User', () => ({
    updateOne: jest.fn()
}));

const mongoose = require('mongoose');
const Ball = require('../models/Ball');
const Prediction = require('../models/Prediction');
const User = require('../models/User');

const { scorePredictions } = require('../services/predictionService');

describe('scorePredictions', () => {
    let session;

    beforeEach(() => {
        jest.resetAllMocks();

        session = {
            withTransaction: jest.fn(async (callback) => callback()),
            endSession: jest.fn().mockResolvedValue(undefined)
        };

        mongoose.startSession.mockResolvedValue(session);

        Ball.find.mockReturnValue({
            session: jest.fn().mockResolvedValue([
                { runs: 4, extras: 0 },
                { runs: 2, extras: 1 }
            ])
        });

        Prediction.find.mockReturnValue({
            session: jest.fn().mockResolvedValue([])
        });

        Prediction.updateOne.mockResolvedValue({
            modifiedCount: 1
        });

        User.updateOne.mockResolvedValue({
            modifiedCount: 1
        });
    });

    afterEach(() => {
        jest.restoreAllMocks();
    });

    test('should award 10 points for an exact prediction', async () => {
        Prediction.find.mockReturnValue({
            session: jest.fn().mockResolvedValue([
                { _id: 'prediction1', userId: 'user1', bucket: '6-10' }
            ])
        });

        await scorePredictions('demo', 1, 0);

        expect(Prediction.updateOne).toHaveBeenCalledWith(
            { _id: 'prediction1', scored: false },
            { $set: { scored: true, pointsAwarded: 10 } },
            { session }
        );

        expect(User.updateOne).toHaveBeenCalledWith(
            { _id: 'user1' },
            { $inc: { points: 10 } },
            { session }
        );
    });

    test('should award 3 points for an adjacent prediction', async () => {
        Prediction.find.mockReturnValue({
            session: jest.fn().mockResolvedValue([
                { _id: 'prediction2', userId: 'user2', bucket: '0-5' }
            ])
        });

        await scorePredictions('demo', 1, 0);

        expect(Prediction.updateOne).toHaveBeenCalledWith(
            expect.any(Object),
            { $set: { scored: true, pointsAwarded: 3 } },
            { session }
        );

        expect(User.updateOne).toHaveBeenCalledWith(
            { _id: 'user2' },
            { $inc: { points: 3 } },
            { session }
        );
    });

    test('should award zero points for an incorrect prediction', async () => {
        Ball.find.mockReturnValue({
            session: jest.fn().mockResolvedValue([
                { runs: 7, extras: 0 },
                { runs: 5, extras: 0 }
            ])
        });

        Prediction.find.mockReturnValue({
            session: jest.fn().mockResolvedValue([
                { _id: 'prediction3', userId: 'user3', bucket: '0-5' }
            ])
        });

        await scorePredictions('demo', 1, 0);

        expect(Prediction.updateOne).toHaveBeenCalledWith(
            expect.any(Object),
            { $set: { scored: true, pointsAwarded: 0 } },
            { session }
        );

        expect(User.updateOne).not.toHaveBeenCalled();
    });

    test('should not reward a prediction that was not claimed', async () => {
        Prediction.find.mockReturnValue({
            session: jest.fn().mockResolvedValue([
                { _id: 'prediction4', userId: 'user4', bucket: '6-10' }
            ])
        });

        Prediction.updateOne.mockResolvedValue({
            modifiedCount: 0
        });

        await scorePredictions('demo', 1, 0);

        expect(User.updateOne).not.toHaveBeenCalled();
    });

    test('should handle an over with no predictions', async () => {
        await scorePredictions('demo', 1, 0);

        expect(Prediction.updateOne).not.toHaveBeenCalled();
        expect(User.updateOne).not.toHaveBeenCalled();
        expect(session.withTransaction).toHaveBeenCalledTimes(1);
    });

    test('should end the session after successful scoring', async () => {
        await scorePredictions('demo', 1, 0);

        expect(session.endSession).toHaveBeenCalledTimes(1);
    });

    test('should end the session and rethrow errors', async () => {
        const error = new Error('Database failure');

        Ball.find.mockReturnValue({
            session: jest.fn().mockRejectedValue(error)
        });

        const consoleSpy = jest
            .spyOn(console, 'error')
            .mockImplementation(() => {});

        await expect(
            scorePredictions('demo', 1, 0)
        ).rejects.toThrow('Database failure');

        expect(session.endSession).toHaveBeenCalledTimes(1);
        expect(consoleSpy).toHaveBeenCalled();
    });
});
