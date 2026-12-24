jest.mock('../models/Commentary', () => ({
    find: jest.fn()
}));

jest.mock('../models/Match', () => ({
    findOne: jest.fn()
}));

const Commentary = require('../models/Commentary');
const Match = require('../models/Match');

const {
    getCommentaries
} = require('../controllers/commentaryController');

describe('Commentary Controller', () => {
    let req;
    let res;

    beforeEach(() => {
        jest.clearAllMocks();

        req = {
            params: {
                id: 'match-123'
            }
        };

        res = {
            status: jest.fn().mockReturnThis(),
            json: jest.fn().mockReturnThis()
        };
    });

    test('returns 404 when match does not exist', async () => {
        Match.findOne.mockResolvedValue(null);

        await getCommentaries(req, res);

        expect(Match.findOne).toHaveBeenCalledWith({
            matchId: 'match-123'
        });

        expect(res.status).toHaveBeenCalledWith(404);

        expect(res.json).toHaveBeenCalledWith({
            message: 'Match not found'
        });

        expect(Commentary.find).not.toHaveBeenCalled();
    });

    test('returns commentaries for an existing match', async () => {
        const commentaries = [
            { seq: 1, text: 'First ball' },
            { seq: 2, text: 'Second ball' },
            { seq: 3, text: 'Third ball' }
        ];

        const query = {
            sort: jest.fn().mockReturnThis(),
            limit: jest.fn().mockReturnThis(),
            select: jest.fn().mockResolvedValue(commentaries)
        };

        Match.findOne.mockResolvedValue({
            matchId: 'match-123'
        });

        Commentary.find.mockReturnValue(query);

        await getCommentaries(req, res);

        expect(Commentary.find).toHaveBeenCalledWith({
            matchId: 'match-123'
        });

        expect(query.sort).toHaveBeenCalledWith({
            seq: -1
        });

        expect(query.limit).toHaveBeenCalledWith(50);

        expect(query.select).toHaveBeenCalledWith(
            'seq innings text status -_id'
        );

        expect(res.status).toHaveBeenCalledWith(200);

        expect(res.json).toHaveBeenCalledWith({
            commentaries: [
                { seq: 3, text: 'Third ball' },
                { seq: 2, text: 'Second ball' },
                { seq: 1, text: 'First ball' }
            ]
        });
    });

    test('returns an empty array when no commentaries exist', async () => {
        const query = {
            sort: jest.fn().mockReturnThis(),
            limit: jest.fn().mockReturnThis(),
            select: jest.fn().mockResolvedValue([])
        };

        Match.findOne.mockResolvedValue({
            matchId: 'match-123'
        });

        Commentary.find.mockReturnValue(query);

        await getCommentaries(req, res);

        expect(res.status).toHaveBeenCalledWith(200);

        expect(res.json).toHaveBeenCalledWith({
            commentaries: []
        });
    });

    test('returns 500 when match lookup fails', async () => {
        Match.findOne.mockRejectedValue(
            new Error('Database unavailable')
        );

        await getCommentaries(req, res);

        expect(res.status).toHaveBeenCalledWith(500);

        expect(res.json).toHaveBeenCalledWith({
            message: 'Failed to fetch commentary'
        });
    });

    test('returns 500 when commentary lookup fails', async () => {
        const query = {
            sort: jest.fn().mockReturnThis(),
            limit: jest.fn().mockReturnThis(),
            select: jest.fn().mockRejectedValue(
                new Error('Database unavailable')
            )
        };

        Match.findOne.mockResolvedValue({
            matchId: 'match-123'
        });

        Commentary.find.mockReturnValue(query);

        await getCommentaries(req, res);

        expect(res.status).toHaveBeenCalledWith(500);

        expect(res.json).toHaveBeenCalledWith({
            message: 'Failed to fetch commentary'
        });
    });
});