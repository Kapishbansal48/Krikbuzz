jest.mock('../models/Match', () => ({
    findOne: jest.fn()
}));

jest.mock('../models/Ball', () => ({
    exists: jest.fn()
}));

jest.mock('../models/Prediction', () => ({
    create: jest.fn(),
    aggregate: jest.fn()
}));

jest.mock('../models/User', () => ({
    findById: jest.fn()
}));

const request = require('supertest');
const Match = require('../models/Match');
const Ball = require('../models/Ball');
const Prediction = require('../models/Prediction');
const User = require('../models/User');
const jwt = require('jsonwebtoken');

const { app } = require('../server');

describe('Prediction API', () => {

    const createAuthToken = () => {
        return jwt.sign(
            { id: 'user123' },
            process.env.JWT_SECRET
        );
    };

    beforeEach(() => {
        jest.resetAllMocks();

        User.findById.mockResolvedValue({
            _id: 'user123',
            name: 'Test User',
            email: 'test@example.com',
            role: 'fan'
        });
    });

    // 1. Reject unauthenticated prediction
    test('Rejects prediction without authentication', async () => {
        const response = await request(app)
            .post('/api/matches/demo/predictions')
            .send({
                innings: 1,
                over: 0,
                bucket: '6-10'
            });

        expect(response.statusCode).toBe(401);
        expect(Prediction.create).not.toHaveBeenCalled();
    });

    // 2. Reject invalid prediction data
    test('Rejects invalid prediction data', async () => {
        const token = createAuthToken();

        const response = await request(app)
            .post('/api/matches/demo/predictions')
            .set('Authorization', `Bearer ${token}`)
            .send({
                innings: 1,
                over: -1,
                bucket: 'invalid'
            });

        expect(response.statusCode).toBe(400);
        expect(response.body.message).toBe(
            'Invalid prediction data'
        );

        expect(Match.findOne).not.toHaveBeenCalled();
        expect(Prediction.create).not.toHaveBeenCalled();
    });

    // 3. Missing match
    test('Leaderboard returns 404 for missing match', async () => {
        Match.findOne.mockResolvedValue(null);

        const response = await request(app)
            .get('/api/matches/demo/leaderboard');

        expect(response.statusCode).toBe(404);
        expect(response.body.message).toBe('Match not found');
    });

    // 4. Successful leaderboard
    test('Returns match leaderboard', async () => {
        const mockLeaderboard = [
            {
                userId: 'user123',
                name: 'Test User',
                points: 50
            }
        ];

        Match.findOne.mockResolvedValue({
            matchId: 'demo'
        });

        Prediction.aggregate.mockResolvedValue(
            mockLeaderboard
        );

        const response = await request(app)
            .get('/api/matches/demo/leaderboard');

        expect(response.statusCode).toBe(200);
        expect(response.body.leaderboard).toEqual(
            mockLeaderboard
        );
    });

    // 5. Successful authenticated prediction
    test('Authenticated user can submit a valid prediction', async () => {
        const token = createAuthToken();

        const mockPrediction = {
            _id: 'prediction123',
            matchId: 'demo',
            userId: 'user123',
            innings: 1,
            over: 0,
            bucket: '6-10'
        };

        Match.findOne.mockResolvedValue({
            matchId: 'demo',
            status: 'live',
            currentInnings: 1,
            legalBalls: 0
        });

        Ball.exists.mockResolvedValue(false);
        Prediction.create.mockResolvedValue(mockPrediction);

        const response = await request(app)
            .post('/api/matches/demo/predictions')
            .set('Authorization', `Bearer ${token}`)
            .send({
                innings: 1,
                over: 0,
                bucket: '6-10'
            });

        expect(response.statusCode).toBe(201);
        expect(response.body.message).toBe(
            'Prediction submitted successfully'
        );
        expect(response.body.prediction).toEqual(
            mockPrediction
        );

        expect(Prediction.create).toHaveBeenCalledWith({
            matchId: 'demo',
            userId: 'user123',
            innings: 1,
            over: 0,
            bucket: '6-10'
        });
    });

    // 6. Duplicate prediction
    test('Rejects duplicate prediction for the same over', async () => {
        const token = createAuthToken();

        Match.findOne.mockResolvedValue({
            matchId: 'demo',
            status: 'live',
            currentInnings: 1,
            legalBalls: 0
        });

        Ball.exists.mockResolvedValue(false);

        const duplicateError = new Error('Duplicate prediction');
        duplicateError.code = 11000;

        Prediction.create.mockRejectedValue(duplicateError);

        const response = await request(app)
            .post('/api/matches/demo/predictions')
            .set('Authorization', `Bearer ${token}`)
            .send({
                innings: 1,
                over: 0,
                bucket: '6-10'
            });

        expect(response.statusCode).toBe(409);
        expect(response.body.message).toBe(
            'You have already predicted for this over'
        );
    });

    // 7. Reject predictions when match is not live
    test('Rejects predictions when match is not live', async () => {
        const token = createAuthToken();

        Match.findOne.mockResolvedValue({
            matchId: 'demo',
            status: 'completed',
            currentInnings: 1,
            legalBalls: 0
        });

        const response = await request(app)
            .post('/api/matches/demo/predictions')
            .set('Authorization', `Bearer ${token}`)
            .send({
                innings: 1,
                over: 0,
                bucket: '6-10'
            });

        expect(response.statusCode).toBe(400);
        expect(response.body.message).toBe(
            'Predictions are only allowed during live matches'
        );

        expect(Ball.exists).not.toHaveBeenCalled();
        expect(Prediction.create).not.toHaveBeenCalled();
    });

    // 8. Reject predictions for wrong innings
    test('Rejects predictions for the wrong innings', async () => {
        const token = createAuthToken();

        Match.findOne.mockResolvedValue({
            matchId: 'demo',
            status: 'live',
            currentInnings: 2,
            legalBalls: 0
        });

        const response = await request(app)
            .post('/api/matches/demo/predictions')
            .set('Authorization', `Bearer ${token}`)
            .send({
                innings: 1,
                over: 0,
                bucket: '6-10'
            });

        expect(response.statusCode).toBe(400);
        expect(response.body.message).toBe('Invalid innings');

        expect(Ball.exists).not.toHaveBeenCalled();
        expect(Prediction.create).not.toHaveBeenCalled();
    });

    // 9. Predict next over after current over starts
    test('Requires prediction for the next over when current over has started', async () => {
        const token = createAuthToken();

        const mockPrediction = {
            _id: 'prediction456',
            matchId: 'demo',
            userId: 'user123',
            innings: 1,
            over: 2,
            bucket: '6-10'
        };

        Match.findOne.mockResolvedValue({
            matchId: 'demo',
            status: 'live',
            currentInnings: 1,
            legalBalls: 8
        });

        Ball.exists.mockResolvedValue(true);
        Prediction.create.mockResolvedValue(mockPrediction);

        const response = await request(app)
            .post('/api/matches/demo/predictions')
            .set('Authorization', `Bearer ${token}`)
            .send({
                innings: 1,
                over: 2,
                bucket: '6-10'
            });

        expect(response.statusCode).toBe(201);

        expect(Ball.exists).toHaveBeenCalledWith({
            matchId: 'demo',
            innings: 1,
            over: 1
        });

        expect(Prediction.create).toHaveBeenCalledWith({
            matchId: 'demo',
            userId: 'user123',
            innings: 1,
            over: 2,
            bucket: '6-10'
        });
    });
});
