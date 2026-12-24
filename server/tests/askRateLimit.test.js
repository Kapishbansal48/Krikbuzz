const askRateLimit = require('../middleware/askRateLimit');

describe('askRateLimit', () => {
    let req;
    let res;
    let next;
    let now;

    beforeEach(() => {
        jest.resetModules();
        jest.useFakeTimers();

        now = Date.now();
        jest.setSystemTime(now);

        req = {
            user: {
                _id: 'user-' + Math.random()
            }
        };

        res = {
            status: jest.fn().mockReturnThis(),
            json: jest.fn()
        };

        next = jest.fn();
    });

    afterEach(() => {
        jest.useRealTimers();
    });

    test('should allow the first request', () => {
        askRateLimit(req, res, next);

        expect(next).toHaveBeenCalledTimes(1);
        expect(res.status).not.toHaveBeenCalled();
    });

    test('should allow five requests within one minute', () => {
        for (let i = 0; i < 5; i++) {
            askRateLimit(req, res, next);
        }

        expect(next).toHaveBeenCalledTimes(5);
        expect(res.status).not.toHaveBeenCalled();
    });

    test('should reject the sixth request within one minute', () => {
        for (let i = 0; i < 5; i++) {
            askRateLimit(req, res, next);
        }

        askRateLimit(req, res, next);

        expect(next).toHaveBeenCalledTimes(5);

        expect(res.status).toHaveBeenCalledWith(429);
        expect(res.json).toHaveBeenCalledWith({
            message: 'Too many questions. Please try again in a minute.'
        });
    });

    test('should maintain separate request limits for different users', () => {
        for (let i = 0; i < 5; i++) {
            askRateLimit(req, res, next);
        }

        const secondUserReq = {
            user: {
                _id: 'different-user'
            }
        };

        askRateLimit(secondUserReq, res, next);

        expect(next).toHaveBeenCalledTimes(6);
        expect(res.status).not.toHaveBeenCalled();
    });

    test('should allow requests again after the one-minute window expires', () => {
        for (let i = 0; i < 5; i++) {
            askRateLimit(req, res, next);
        }

        askRateLimit(req, res, next);

        expect(res.status).toHaveBeenCalledWith(429);

        jest.setSystemTime(now + 60 * 1000 + 1);

        res.status.mockClear();
        res.json.mockClear();

        askRateLimit(req, res, next);

        expect(next).toHaveBeenCalledTimes(6);
        expect(res.status).not.toHaveBeenCalled();
    });

    test('should retain requests that are still inside the time window', () => {
        for (let i = 0; i < 5; i++) {
            askRateLimit(req, res, next);
        }

        jest.setSystemTime(now + 30 * 1000);

        askRateLimit(req, res, next);

        expect(res.status).toHaveBeenCalledWith(429);
    });
});
