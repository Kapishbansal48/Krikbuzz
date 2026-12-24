require('dotenv').config();
jest.mock('../models/User', () => ({
    findById: jest.fn()
}));

const jwt = require('jsonwebtoken');
const User = require('../models/User');
const { protect } = require('../middleware/authMiddleware');
const chatRateLimit = require('../middleware/chatRateLimit');

const createResponse = () => {
    const res = {};

    res.status = jest.fn().mockReturnValue(res);
    res.json = jest.fn().mockReturnValue(res);

    return res;
};

describe('Authentication middleware', () => {
    beforeEach(() => {
        jest.clearAllMocks();
    });

    test('rejects requests without an authorization token', async () => {
        const req = { headers: {} };
        const res = createResponse();
        const next = jest.fn();

        await protect(req, res, next);

        expect(res.status).toHaveBeenCalledWith(401);
        expect(next).not.toHaveBeenCalled();
    });

    test('rejects invalid JWT tokens', async () => {
        const req = {
            headers: {
                authorization: 'Bearer invalid-token'
            }
        };
        const res = createResponse();
        const next = jest.fn();

        await protect(req, res, next);

        expect(res.status).toHaveBeenCalledWith(401);
        expect(next).not.toHaveBeenCalled();
    });

    test('rejects tokens belonging to deleted users', async () => {
        const token = jwt.sign(
            { id: 'deleted-user' },
            process.env.JWT_SECRET
        );

        User.findById.mockResolvedValue(null);

        const req = {
            headers: {
                authorization: `Bearer ${token}`
            }
        };
        const res = createResponse();
        const next = jest.fn();

        await protect(req, res, next);

        expect(res.status).toHaveBeenCalledWith(401);
        expect(next).not.toHaveBeenCalled();
    });

    test('attaches the user and calls next for valid tokens', async () => {
        const user = {
            _id: 'user123',
            name: 'Test User',
            role: 'fan'
        };

        const token = jwt.sign(
            { id: 'user123' },
            process.env.JWT_SECRET
        );

        User.findById.mockResolvedValue(user);

        const req = {
            headers: {
                authorization: `Bearer ${token}`
            }
        };
        const res = createResponse();
        const next = jest.fn();

        await protect(req, res, next);

        expect(req.user).toEqual(user);
        expect(next).toHaveBeenCalledTimes(1);
    });

    test('rejects requests when user lookup throws an error', async () => {
        const token = jwt.sign(
            { id: 'user123' },
            process.env.JWT_SECRET
        );

        User.findById.mockRejectedValue(
            new Error('Database unavailable')
        );

        const req = {
            headers: {
                authorization: `Bearer ${token}`
            }
        };
        const res = createResponse();
        const next = jest.fn();

        await protect(req, res, next);

        expect(res.status).toHaveBeenCalledWith(401);
        expect(next).not.toHaveBeenCalled();
    });
});

describe('Chat rate limit middleware', () => {
    test('allows five messages and blocks the sixth', () => {
        const req = {
            user: { _id: 'rate-limit-user-1' }
        };
        const res = createResponse();
        const next = jest.fn();

        for (let i = 0; i < 5; i++) {
            chatRateLimit(req, res, next);
        }

        expect(next).toHaveBeenCalledTimes(5);

        chatRateLimit(req, res, next);

        expect(res.status).toHaveBeenCalledWith(429);
        expect(next).toHaveBeenCalledTimes(5);
    });

    test('tracks different users independently', () => {
        const firstReq = {
            user: { _id: 'rate-limit-user-2' }
        };
        const secondReq = {
            user: { _id: 'rate-limit-user-3' }
        };

        const firstRes = createResponse();
        const secondRes = createResponse();

        const firstNext = jest.fn();
        const secondNext = jest.fn();

        for (let i = 0; i < 5; i++) {
            chatRateLimit(firstReq, firstRes, firstNext);
        }

        chatRateLimit(secondReq, secondRes, secondNext);

        expect(firstRes.status).not.toHaveBeenCalled();
        expect(secondNext).toHaveBeenCalledTimes(1);
    });

    test('allows messages again after the rate-limit window expires', () => {
        const nowSpy = jest.spyOn(Date, 'now');

        try {
            nowSpy.mockReturnValue(1000);

            const req = {
                user: { _id: 'rate-limit-user-4' }
            };

            const firstRes = createResponse();
            const firstNext = jest.fn();

            for (let i = 0; i < 5; i++) {
                chatRateLimit(req, firstRes, firstNext);
            }

            nowSpy.mockReturnValue(12000);

            const secondRes = createResponse();
            const secondNext = jest.fn();

            chatRateLimit(req, secondRes, secondNext);

            expect(secondNext).toHaveBeenCalledTimes(1);
            expect(secondRes.status).not.toHaveBeenCalled();
        } finally {
            nowSpy.mockRestore();
        }
    });
});
