const userMessages = new Map();

const chatRateLimit = (req, res, next) => {
    const userId = req.user._id.toString();
    const now = Date.now();

    const windowMs = 10 * 1000;
    const maxMessages = 5;

    const timestamps = userMessages.get(userId) || [];

    const recentMessages = timestamps.filter(
        (timestamp) => now - timestamp < windowMs
    );

    if (recentMessages.length >= maxMessages) {
        return res.status(429).json({
            message: 'Too many messages. Please wait before sending again.'
        });
    }

    recentMessages.push(now);
    userMessages.set(userId, recentMessages);

    next();
};

module.exports = chatRateLimit;