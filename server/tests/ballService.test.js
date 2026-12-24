jest.mock('mongoose', () => ({
    startSession: jest.fn()
}));

jest.mock('../models/Match', () => ({
    findOne: jest.fn(),
    updateOne: jest.fn()
}));

jest.mock('../models/Ball', () => ({
    create: jest.fn()
}));

jest.mock('../websocket/socketServer', () => ({
    broadcastBall: jest.fn()
}));

jest.mock('../services/predictionService', () => ({
    scorePredictions: jest.fn()
}));

jest.mock('../services/aiService', () => ({
    generateAndSaveCommentary: jest.fn()
}));

const mongoose = require('mongoose');

const Match = require('../models/Match');
const Ball = require('../models/Ball');

const { broadcastBall } = require('../websocket/socketServer');
const { scorePredictions } = require('../services/predictionService');
const {
    generateAndSaveCommentary
} = require('../services/aiService');

const { saveBall } = require('../services/ballService');

describe('saveBall', () => {
    let session;
    let match;
    let savedBall;
    let delivery;

    beforeEach(() => {
        jest.resetAllMocks();

        session = {
            withTransaction: jest.fn(async callback => callback()),
            endSession: jest.fn().mockResolvedValue(undefined)
        };

        mongoose.startSession.mockResolvedValue(session);

        match = {
            _id: 'match-db-id',
            matchId: 'demo',
            lastSeq: 10,
            currentInnings: 1,
            legalBalls: 0
        };

        savedBall = {
            _id: 'ball-id',
            matchId: 'demo',
            innings: 1,
            seq: 11,
            over: 0,
            ball: 1,
            runs: 4,
            extras: 0
        };

        delivery = {
            batter: 'Player A',
            bowler: 'Player B',
            runs: 4,
            extras: 0,
            extraType: null,
            isLegal: true,
            isWicket: false,
            wicketType: null,
            commentary: 'A boundary!'
        };

        Match.findOne.mockReturnValue({
            session: jest.fn().mockResolvedValue(match)
        });

        Ball.create.mockResolvedValue([savedBall]);

        Match.updateOne.mockResolvedValue({
            modifiedCount: 1
        });

        generateAndSaveCommentary.mockResolvedValue(undefined);
        scorePredictions.mockResolvedValue(undefined);
    });

    afterEach(() => {
        jest.restoreAllMocks();
    });

    test('should save a ball successfully', async () => {
        const result = await saveBall('demo', delivery);

        expect(result).toBe(savedBall);

        expect(Ball.create).toHaveBeenCalledWith(
            [{
                matchId: 'demo',
                innings: 1,
                seq: 11,
                over: 0,
                ball: 1,
                batter: 'Player A',
                bowler: 'Player B',
                runs: 4,
                extras: 0,
                extraType: null,
                isLegal: true,
                isWicket: false,
                wicketType: null,
                commentary: 'A boundary!'
            }],
            { session }
        );
    });

    test('should find the match using the transaction session', async () => {
        await saveBall('demo', delivery);

        expect(Match.findOne).toHaveBeenCalledWith({
            matchId: 'demo'
        });

        expect(Match.findOne.mock.results[0].value.session)
            .toHaveBeenCalledWith(session);
    });

    test('should update the match scoreboard atomically', async () => {
        await saveBall('demo', delivery);

        expect(Match.updateOne).toHaveBeenCalledWith(
            {
                _id: 'match-db-id',
                lastSeq: 10
            },
            {
                $inc: {
                    runs: 4,
                    wickets: 0,
                    legalBalls: 1,
                    lastSeq: 1
                }
            },
            { session }
        );
    });

    test('should broadcast the ball after the transaction commits', async () => {
        await saveBall('demo', delivery);

        expect(session.withTransaction).toHaveBeenCalledTimes(1);
        expect(broadcastBall).toHaveBeenCalledWith('demo', savedBall);
    });

    test('should generate AI commentary after saving a ball', async () => {
        await saveBall('demo', delivery);

        expect(generateAndSaveCommentary)
            .toHaveBeenCalledWith(savedBall);
    });

    test('should throw an error when the match does not exist', async () => {
        Match.findOne.mockReturnValue({
            session: jest.fn().mockResolvedValue(null)
        });

        const consoleSpy = jest
            .spyOn(console, 'error')
            .mockImplementation(() => {});

        await expect(
            saveBall('demo', delivery)
        ).rejects.toThrow('Match not found');

        expect(Ball.create).not.toHaveBeenCalled();
        expect(Match.updateOne).not.toHaveBeenCalled();
        expect(broadcastBall).not.toHaveBeenCalled();
        expect(generateAndSaveCommentary).not.toHaveBeenCalled();

        expect(session.endSession).toHaveBeenCalledTimes(1);

        consoleSpy.mockRestore();
    });

    test('should throw an error if a concurrent match update is detected', async () => {
        Match.updateOne.mockResolvedValue({
            modifiedCount: 0
        });

        const consoleSpy = jest
            .spyOn(console, 'error')
            .mockImplementation(() => {});

        await expect(
            saveBall('demo', delivery)
        ).rejects.toThrow('Concurrent match update detected');

        expect(broadcastBall).not.toHaveBeenCalled();
        expect(generateAndSaveCommentary).not.toHaveBeenCalled();

        expect(session.endSession).toHaveBeenCalledTimes(1);

        consoleSpy.mockRestore();
    });

    test('should increment wickets when the delivery is a wicket', async () => {
        delivery.isWicket = true;
        delivery.wicketType = 'bowled';

        await saveBall('demo', delivery);

        expect(Match.updateOne).toHaveBeenCalledWith(
            expect.any(Object),
            {
                $inc: {
                    runs: 4,
                    wickets: 1,
                    legalBalls: 1,
                    lastSeq: 1
                }
            },
            { session }
        );
    });

    test('should not increment legal balls for an illegal delivery', async () => {
        delivery.isLegal = false;
        delivery.extras = 1;
        delivery.runs = 0;

        await saveBall('demo', delivery);

        expect(Match.updateOne).toHaveBeenCalledWith(
            expect.any(Object),
            {
                $inc: {
                    runs: 1,
                    wickets: 0,
                    legalBalls: 0,
                    lastSeq: 1
                }
            },
            { session }
        );
    });

    test('should calculate the correct over and ball number', async () => {
        match.legalBalls = 8;

        await saveBall('demo', delivery);

        expect(Ball.create).toHaveBeenCalledWith(
            [
                expect.objectContaining({
                    over: 1,
                    ball: 3
                })
            ],
            { session }
        );
    });

    test('should trigger prediction scoring after a completed over', async () => {
        match.legalBalls = 5;
        match.currentInnings = 2;

        savedBall.over = 0;

        await saveBall('demo', delivery);

        expect(scorePredictions).toHaveBeenCalledWith(
            'demo',
            2,
            0
        );
    });

    test('should not score predictions before an over is completed', async () => {
        match.legalBalls = 3;

        await saveBall('demo', delivery);

        expect(scorePredictions).not.toHaveBeenCalled();
    });

    test('should not score predictions after an illegal delivery', async () => {
        match.legalBalls = 5;
        delivery.isLegal = false;

        await saveBall('demo', delivery);

        expect(scorePredictions).not.toHaveBeenCalled();
    });

    test('should continue if AI commentary generation fails', async () => {
        generateAndSaveCommentary.mockRejectedValue(
            new Error('AI service unavailable')
        );

        const consoleSpy = jest
            .spyOn(console, 'error')
            .mockImplementation(() => {});

        const result = await saveBall('demo', delivery);

        await Promise.resolve();

        expect(result).toBe(savedBall);
        expect(broadcastBall).toHaveBeenCalled();

        consoleSpy.mockRestore();
    });

    test('should continue if prediction scoring fails', async () => {
        match.legalBalls = 5;

        scorePredictions.mockRejectedValue(
            new Error('Prediction scoring failed')
        );

        const consoleSpy = jest
            .spyOn(console, 'error')
            .mockImplementation(() => {});

        const result = await saveBall('demo', delivery);

        await Promise.resolve();

        expect(result).toBe(savedBall);
        expect(broadcastBall).toHaveBeenCalled();

        consoleSpy.mockRestore();
    });

    test('should throw an error if ball creation fails', async () => {
        Ball.create.mockRejectedValue(
            new Error('Ball creation failed')
        );

        const consoleSpy = jest
            .spyOn(console, 'error')
            .mockImplementation(() => {});

        await expect(
            saveBall('demo', delivery)
        ).rejects.toThrow('Ball creation failed');

        expect(broadcastBall).not.toHaveBeenCalled();
        expect(session.endSession).toHaveBeenCalledTimes(1);

        consoleSpy.mockRestore();
    });

    test('should end the session after successful saving', async () => {
        await saveBall('demo', delivery);

        expect(session.endSession).toHaveBeenCalledTimes(1);
    });

    test('should end the session after a transaction failure', async () => {
        session.withTransaction.mockRejectedValue(
            new Error('Transaction failed')
        );

        const consoleSpy = jest
            .spyOn(console, 'error')
            .mockImplementation(() => {});

        await expect(
            saveBall('demo', delivery)
        ).rejects.toThrow('Transaction failed');

        expect(broadcastBall).not.toHaveBeenCalled();
        expect(session.endSession).toHaveBeenCalledTimes(1);

        consoleSpy.mockRestore();
    });
});
