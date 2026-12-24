jest.mock('../models/Match', () => ({
    find: jest.fn(),
    findOne: jest.fn()
}));

jest.mock('../models/Ball', () => ({
    find: jest.fn()
}));

jest.mock('../utils/scoreUtils', () => ({
    calculateScore: jest.fn()
}));

const request = require('supertest');
const Match = require('../models/Match');
const Ball = require('../models/Ball');
const { calculateScore } = require('../utils/scoreUtils');
const { app } = require('../server');

describe('Match API', () => {
    beforeEach(() => {
        jest.clearAllMocks();
    });

    // 1. Fetch all matches
    test('GET /api/matches returns all matches', async () => {
        const mockMatches = [
            {
                matchId: 'demo',
                teamA: 'India',
                teamB: 'Australia'
            }
        ];

        Match.find.mockReturnValue({
            sort: jest.fn().mockResolvedValue(mockMatches)
        });

        const response = await request(app)
            .get('/api/matches');

        expect(response.statusCode).toBe(200);
        expect(response.body.matches).toEqual(mockMatches);
        expect(Match.find).toHaveBeenCalled();
    });

    // 2. Handle getMatches database error
    test('GET /api/matches returns 500 when database query fails', async () => {
        const errorSpy = jest
            .spyOn(console, 'error')
            .mockImplementation(() => {});

        Match.find.mockReturnValue({
            sort: jest.fn().mockRejectedValue(
                new Error('Database error')
            )
        });

        const response = await request(app)
            .get('/api/matches');

        expect(response.statusCode).toBe(500);
        expect(response.body.message).toBe(
            'Failed to fetch matches'
        );

        errorSpy.mockRestore();
    });

    // 3. Fetch an existing match
    test('GET /api/matches/:id returns match and calculated score', async () => {
        const mockMatch = {
            matchId: 'demo',
            teamA: 'India',
            teamB: 'Australia'
        };

        const mockScore = {
            teamA: 150,
            teamB: 120
        };

        Match.findOne.mockResolvedValue(mockMatch);
        calculateScore.mockReturnValue(mockScore);

        const response = await request(app)
            .get('/api/matches/demo');

        expect(response.statusCode).toBe(200);
        expect(response.body.match).toEqual(mockMatch);
        expect(response.body.score).toEqual(mockScore);

        expect(Match.findOne).toHaveBeenCalledWith({
            matchId: 'demo'
        });

        expect(calculateScore).toHaveBeenCalledWith(mockMatch);
    });

    // 4. Fetch a match that does not exist
    test('GET /api/matches/:id returns 404 when match is missing', async () => {
        Match.findOne.mockResolvedValue(null);

        const response = await request(app)
            .get('/api/matches/unknown-match');

        expect(response.statusCode).toBe(404);
        expect(response.body.message).toBe('Match not found');
        expect(calculateScore).not.toHaveBeenCalled();
    });

    // 5. Handle getMatchById database error
    test('GET /api/matches/:id returns 500 when database query fails', async () => {
        const errorSpy = jest
            .spyOn(console, 'error')
            .mockImplementation(() => {});

        Match.findOne.mockRejectedValue(
            new Error('Database error')
        );

        const response = await request(app)
            .get('/api/matches/demo');

        expect(response.statusCode).toBe(500);
        expect(response.body.message).toBe(
            'Failed to fetch match'
        );

        errorSpy.mockRestore();
    });

    // 6. Reject invalid sequence number
    test('GET /api/matches/:id/balls rejects invalid sequence numbers', async () => {
        const response = await request(app)
            .get('/api/matches/demo/balls?since=-1');

        expect(response.statusCode).toBe(400);
        expect(response.body.message).toBe(
            'Invalid sequence number'
        );

        expect(Match.findOne).not.toHaveBeenCalled();
    });

    // 7. Reject non-integer sequence number
    test('GET /api/matches/:id/balls rejects non-integer sequence numbers', async () => {
        const response = await request(app)
            .get('/api/matches/demo/balls?since=1.5');

        expect(response.statusCode).toBe(400);
        expect(response.body.message).toBe(
            'Invalid sequence number'
        );

        expect(Match.findOne).not.toHaveBeenCalled();
    });

    // 8. Reject unsafe sequence number
    test('GET /api/matches/:id/balls rejects unsafe sequence numbers', async () => {
        const response = await request(app)
            .get('/api/matches/demo/balls?since=9007199254740992');

        expect(response.statusCode).toBe(400);
        expect(response.body.message).toBe(
            'Invalid sequence number'
        );

        expect(Match.findOne).not.toHaveBeenCalled();
    });

    // 9. Return 404 when match is missing
    test('GET /api/matches/:id/balls returns 404 when match is missing', async () => {
        Match.findOne.mockResolvedValue(null);

        const response = await request(app)
            .get('/api/matches/unknown-match/balls');

        expect(response.statusCode).toBe(404);
        expect(response.body.message).toBe('Match not found');

        expect(Ball.find).not.toHaveBeenCalled();
    });

    // 10. Fetch balls after a sequence number
    test('GET /api/matches/:id/balls returns balls after sequence', async () => {
        const mockBalls = [
            { matchId: 'demo', seq: 2, runs: 4 },
            { matchId: 'demo', seq: 3, runs: 1 }
        ];

        Match.findOne.mockResolvedValue({
            matchId: 'demo'
        });

        const leanMock = jest.fn().mockResolvedValue(mockBalls);
        const sortMock = jest.fn().mockReturnValue({
            lean: leanMock
        });

        Ball.find.mockReturnValue({
            sort: sortMock
        });

        const response = await request(app)
            .get('/api/matches/demo/balls?since=1');

        expect(response.statusCode).toBe(200);
        expect(response.body.balls).toEqual(mockBalls);

        expect(Ball.find).toHaveBeenCalledWith({
            matchId: 'demo',
            seq: { $gt: 1 }
        });

        expect(sortMock).toHaveBeenCalledWith({ seq: 1 });
        expect(leanMock).toHaveBeenCalled();
    });

    // 11. Handle match lookup error in getMatchBalls
    test('GET /api/matches/:id/balls returns 500 when match lookup fails', async () => {
        const errorSpy = jest
            .spyOn(console, 'error')
            .mockImplementation(() => {});

        Match.findOne.mockRejectedValue(
            new Error('Database error')
        );

        const response = await request(app)
            .get('/api/matches/demo/balls');

        expect(response.statusCode).toBe(500);
        expect(response.body.message).toBe(
            'Failed to fetch balls'
        );

        expect(Ball.find).not.toHaveBeenCalled();

        errorSpy.mockRestore();
    });

    // 12. Handle ball lookup error
    test('GET /api/matches/:id/balls returns 500 when ball query fails', async () => {
        const errorSpy = jest
            .spyOn(console, 'error')
            .mockImplementation(() => {});

        Match.findOne.mockResolvedValue({
            matchId: 'demo'
        });

        Ball.find.mockReturnValue({
            sort: jest.fn().mockReturnValue({
                lean: jest.fn().mockRejectedValue(
                    new Error('Database error')
                )
            })
        });

        const response = await request(app)
            .get('/api/matches/demo/balls?since=1');

        expect(response.statusCode).toBe(500);
        expect(response.body.message).toBe(
            'Failed to fetch balls'
        );

        errorSpy.mockRestore();
    });
});
