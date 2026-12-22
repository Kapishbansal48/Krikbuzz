const userRequests = new Map();

const askRateLimit = (req, res, next) => {
    const userId = req.user._id.toString();
    const now = Date.now();

    const windowMs = 60 * 1000; // 1 minute
    const maxRequests = 5;

    const timestamps = userRequests.get(userId) || [];

    const recentRequests = timestamps.filter(
        timestamp => now - timestamp < windowMs
    );

    if (recentRequests.length >= maxRequests) {
        return res.status(429).json({
            message: 'Too many questions. Please try again in a minute.'
        });
    }

    recentRequests.push(now);
    userRequests.set(userId, recentRequests);

    next();
};

module.exports = askRateLimit;