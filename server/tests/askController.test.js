jest.mock('../models/Match', () => ({
    findOne: jest.fn()
}));

jest.mock('../models/Ball', () => ({
    find: jest.fn()
}));

jest.mock('../services/aiService', () => ({
    answerMatchQuestion: jest.fn()
}));

const Match = require('../models/Match');
const Ball = require('../models/Ball');
const { answerMatchQuestion } = require('../services/aiService');

const { askMatch } = require('../controllers/askController');

describe('askMatch', () => {
    let req;
    let res;
    let recentBalls;
    let consoleSpy;

    const mockMatch = {
        matchId: 'demo',
        team1: 'India',
        team2: 'Australia',
        status: 'live',
        currentInnings: 1,
        battingTeam: 'India',
        bowlingTeam: 'Australia',
        legalBalls: 12,
        runs: 25,
        wickets: 2,
        target: 180
    };

    beforeEach(() => {
        jest.resetAllMocks();

        req = {
            params: { id: 'demo' },
            body: { question: 'What is the current score?' }
        };

        res = {
            status: jest.fn().mockReturnThis(),
            json: jest.fn()
        };

        recentBalls = [
            { seq: 1, runs: 4 },
            { seq: 2, runs: 1 }
        ];

        Match.findOne.mockResolvedValue(mockMatch);

        Ball.find.mockReturnValue({
            sort: jest.fn().mockReturnThis(),
            limit: jest.fn().mockReturnThis(),
            select: jest.fn().mockReturnThis(),
            lean: jest.fn().mockResolvedValue(recentBalls)
        });

        answerMatchQuestion.mockResolvedValue(
            'India scored 25 runs for 2 wickets.'
        );

        consoleSpy = jest.spyOn(console, 'error')
            .mockImplementation(() => {});
    });

    afterEach(() => {
        consoleSpy.mockRestore();
    });

    test('should return 400 when question is missing', async () => {
        req.body = {};

        await askMatch(req, res);

        expect(res.status).toHaveBeenCalledWith(400);
        expect(res.json).toHaveBeenCalledWith({
            message: 'Please provide a valid question (maximum 500 characters).'
        });

        expect(Match.findOne).not.toHaveBeenCalled();
    });

    test('should reject an empty or whitespace-only question', async () => {
        req.body.question = '   ';

        await askMatch(req, res);

        expect(res.status).toHaveBeenCalledWith(400);
        expect(Match.findOne).not.toHaveBeenCalled();
    });

    test('should reject a non-string question', async () => {
        req.body.question = 123;

        await askMatch(req, res);

        expect(res.status).toHaveBeenCalledWith(400);
        expect(Match.findOne).not.toHaveBeenCalled();
    });

    test('should reject a question longer than 500 characters', async () => {
        req.body.question = 'a'.repeat(501);

        await askMatch(req, res);

        expect(res.status).toHaveBeenCalledWith(400);
        expect(Match.findOne).not.toHaveBeenCalled();
    });

    test('should accept a question containing exactly 500 characters', async () => {
        req.body.question = 'a'.repeat(500);

        await askMatch(req, res);

        expect(res.status).toHaveBeenCalledWith(200);
        expect(answerMatchQuestion).toHaveBeenCalled();
    });

    test('should return 404 when match does not exist', async () => {
        Match.findOne.mockResolvedValue(null);

        await askMatch(req, res);

        expect(res.status).toHaveBeenCalledWith(404);
        expect(res.json).toHaveBeenCalledWith({
            message: 'Match not found.'
        });

        expect(Ball.find).not.toHaveBeenCalled();
        expect(answerMatchQuestion).not.toHaveBeenCalled();
    });

    test('should fetch recent deliveries using the correct query', async () => {
        await askMatch(req, res);

        expect(Ball.find).toHaveBeenCalledWith({
            matchId: 'demo',
            innings: 1
        });

        const query = Ball.find.mock.results[0].value;

        expect(query.sort).toHaveBeenCalledWith({ seq: -1 });
        expect(query.limit).toHaveBeenCalledWith(30);
        expect(query.select).toHaveBeenCalledWith(
            'seq over ball batter bowler runs extras extraType isWicket wicketType'
        );
        expect(query.lean).toHaveBeenCalled();
    });

    test('should build correct match context and return AI answer', async () => {
        await askMatch(req, res);

        expect(answerMatchQuestion).toHaveBeenCalledWith(
            'What is the current score?',
            expect.objectContaining({
                matchId: 'demo',
                team1: 'India',
                team2: 'Australia',
                status: 'live',
                innings: 1,
                battingTeam: 'India',
                bowlingTeam: 'Australia',
                score: {
                    runs: 25,
                    wickets: 2,
                    overs: '2.0',
                    legalBalls: 12,
                    runRate: 12.5
                },
                target: 180,
                recentBalls: [
                    { seq: 2, runs: 1 },
                    { seq: 1, runs: 4 }
                ]
            })
        );

        expect(res.status).toHaveBeenCalledWith(200);
        expect(res.json).toHaveBeenCalledWith({
            answer: 'India scored 25 runs for 2 wickets.'
        });
    });

    test('should trim whitespace from the question', async () => {
        req.body.question = '  Current score?  ';

        await askMatch(req, res);

        expect(answerMatchQuestion).toHaveBeenCalledWith(
            'Current score?',
            expect.any(Object)
        );
    });

    test('should handle zero legal balls without dividing by zero', async () => {
        Match.findOne.mockResolvedValue({
            ...mockMatch,
            legalBalls: 0,
            runs: 0,
            wickets: 0
        });

        await askMatch(req, res);

        const context = answerMatchQuestion.mock.calls[0][1];

        expect(context.score).toEqual({
            runs: 0,
            wickets: 0,
            overs: '0.0',
            legalBalls: 0,
            runRate: 0
        });
    });

    test('should handle missing scoreboard values using defaults', async () => {
        Match.findOne.mockResolvedValue({
            ...mockMatch,
            legalBalls: undefined,
            runs: undefined,
            wickets: undefined,
            target: undefined
        });

        await askMatch(req, res);

        const context = answerMatchQuestion.mock.calls[0][1];

        expect(context.score).toEqual({
            runs: 0,
            wickets: 0,
            overs: '0.0',
            legalBalls: 0,
            runRate: 0
        });

        expect(context.target).toBeNull();
    });

    test('should return 500 when AI service fails', async () => {
        answerMatchQuestion.mockRejectedValue(
            new Error('AI service unavailable')
        );

        await askMatch(req, res);

        expect(res.status).toHaveBeenCalledWith(500);
        expect(res.json).toHaveBeenCalledWith({
            message: 'AI service unavailable'
        });

        expect(consoleSpy).toHaveBeenCalled();
    });

    test('should return 500 when database lookup fails', async () => {
        Match.findOne.mockRejectedValue(
            new Error('Database failure')
        );

        await askMatch(req, res);

        expect(res.status).toHaveBeenCalledWith(500);
        expect(res.json).toHaveBeenCalledWith({
            message: 'Database failure'
        });
    });

    test('should return 500 when fetching recent balls fails', async () => {
        Ball.find.mockImplementation(() => {
            throw new Error('Ball query failed');
        });

        await askMatch(req, res);

        expect(res.status).toHaveBeenCalledWith(500);
        expect(res.json).toHaveBeenCalledWith({
            message: 'Ball query failed'
        });

        expect(answerMatchQuestion).not.toHaveBeenCalled();
    });
});
