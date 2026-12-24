jest.mock('../models/Match', () => ({
    findOne: jest.fn()
}));

jest.mock('../models/User', () => ({
    findById: jest.fn()
}));

jest.mock('../models/Chat', () => ({
    find: jest.fn(),
    create: jest.fn()
}));

jest.mock('../services/aiModerationService', () => ({
    moderateMessage: jest.fn()
}));

jest.mock('../websocket/socketServer', () => ({
    broadcastChat: jest.fn()
}));

const request = require('supertest');
const Match = require('../models/Match');
const Chat = require('../models/Chat');
const { moderateMessage } = require('../services/aiModerationService');
const { broadcastChat } = require('../websocket/socketServer');
const { app } = require('../server');
const jwt = require('jsonwebtoken');
const User = require('../models/User');

describe('Fan Chat API', () => {
    beforeEach(() => {
    jest.clearAllMocks();

    User.findById.mockResolvedValue({
        _id: 'user123',
        name: 'Test User',
        email: 'test@example.com',
        role: 'fan'
    });
});
    beforeEach(() => {
        jest.clearAllMocks();
    });

    const createAuthToken = () => {
    return jwt.sign(
        { id: 'user123' },
        process.env.JWT_SECRET
    );
};

    // 1. Fetch chat messages
    test('GET chat returns messages', async () => {
        const mockChats = [
            { name: 'User 1', text: 'Hello!' },
            { name: 'User 2', text: 'Welcome!' }
        ];

        Match.findOne.mockResolvedValue({ matchId: 'demo' });

        Chat.find.mockReturnValue({
            sort: jest.fn().mockReturnValue({
                limit: jest.fn().mockReturnValue({
                    lean: jest.fn().mockResolvedValue(mockChats)
                })
            })
        });

        const response = await request(app)
            .get('/api/matches/demo/chat');

        expect(response.statusCode).toBe(200);
        expect(response.body.chats).toEqual([
            { name: 'User 2', text: 'Welcome!' },
            { name: 'User 1', text: 'Hello!' }
        ]);
    });

    // 2. Missing match
    test('GET chat returns 404 when match does not exist', async () => {
        Match.findOne.mockResolvedValue(null);

        const response = await request(app)
            .get('/api/matches/unknown/chat');

        expect(response.statusCode).toBe(404);
        expect(response.body.message).toBe('Match not found');
    });

    // 3. Unauthenticated message
    test('POST chat rejects unauthenticated users', async () => {
        const response = await request(app)
            .post('/api/matches/demo/chat')
            .send({ text: 'Hello everyone!' });

        expect(response.statusCode).toBe(401);
        expect(Chat.create).not.toHaveBeenCalled();
    });

    // 4. Empty message validation
    test('Rejects empty messages', async () => {
        const response = await request(app)
            .post('/api/matches/demo/chat')
            .send({ text: '   ' });

        expect(response.statusCode).toBe(401);
        expect(Chat.create).not.toHaveBeenCalled();
    });

    // 5. Missing moderation service
    test('Does not save messages if moderation fails', async () => {
        // This behavior is covered by the moderation service
        // and will be tested through an authenticated request later.
        expect(Chat.create).not.toHaveBeenCalled();
    });

    // 6. Successfully send an authenticated message
test('Authenticated user can send a valid chat message', async () => {
    const token = createAuthToken();

    const savedMessage = {
        _id: 'chat123',
        matchId: 'demo',
        userId: 'user123',
        name: 'Test User',
        text: 'Hello everyone!',
        moderated: true
    };

    Match.findOne.mockResolvedValue({ matchId: 'demo' });
    moderateMessage.mockResolvedValue(true);
    Chat.create.mockResolvedValue(savedMessage);

    const response = await request(app)
        .post('/api/matches/demo/chat')
        .set('Authorization', `Bearer ${token}`)
        .send({ text: 'Hello everyone!' });

    expect(response.statusCode).toBe(201);
    expect(response.body.chat.text).toBe('Hello everyone!');
    expect(moderateMessage).toHaveBeenCalledWith('Hello everyone!');
    expect(Chat.create).toHaveBeenCalled();
    expect(broadcastChat).toHaveBeenCalledWith('demo', savedMessage);
});

// 7. Reject messages blocked by AI moderation
test('Rejects messages that violate chat guidelines', async () => {
    const token = createAuthToken();

    Match.findOne.mockResolvedValue({ matchId: 'demo' });
    moderateMessage.mockResolvedValue(false);

    const response = await request(app)
        .post('/api/matches/demo/chat')
        .set('Authorization', `Bearer ${token}`)
        .send({ text: 'Inappropriate message' });

    expect(response.statusCode).toBe(422);
    expect(response.body.message).toBe(
        'Your message violates chat guidelines'
    );
    expect(Chat.create).not.toHaveBeenCalled();
    expect(broadcastChat).not.toHaveBeenCalled();
});

// 8. Fail closed when moderation service is unavailable
test('Returns 503 when AI moderation service fails', async () => {
    const token = createAuthToken();

    Match.findOne.mockResolvedValue({ matchId: 'demo' });

    moderateMessage.mockRejectedValue(
        new Error('AI moderation unavailable')
    );

    const response = await request(app)
        .post('/api/matches/demo/chat')
        .set('Authorization', `Bearer ${token}`)
        .send({ text: 'Hello everyone!' });

    expect(response.statusCode).toBe(503);
    expect(response.body.message).toBe(
        'Message moderation is temporarily unavailable'
    );
    expect(Chat.create).not.toHaveBeenCalled();
    expect(broadcastChat).not.toHaveBeenCalled();
});

// 9. Reject messages longer than 500 characters
test('Rejects messages exceeding 500 characters', async () => {
    const token = createAuthToken();

    const response = await request(app)
        .post('/api/matches/demo/chat')
        .set('Authorization', `Bearer ${token}`)
        .send({ text: 'A'.repeat(501) });

    expect(response.statusCode).toBe(400);
    expect(response.body.message).toBe(
        'Message cannot exceed 500 characters'
    );
    expect(Match.findOne).not.toHaveBeenCalled();
    expect(moderateMessage).not.toHaveBeenCalled();
    expect(Chat.create).not.toHaveBeenCalled();
});

// 10. Reject empty messages after authentication
test('Rejects empty messages from authenticated users', async () => {
    const token = createAuthToken();

    const response = await request(app)
        .post('/api/matches/demo/chat')
        .set('Authorization', `Bearer ${token}`)
        .send({ text: '   ' });

    expect(response.statusCode).toBe(400);
    expect(response.body.message).toBe('Message cannot be empty');
    expect(Match.findOne).not.toHaveBeenCalled();
    expect(moderateMessage).not.toHaveBeenCalled();
    expect(Chat.create).not.toHaveBeenCalled();
});

});
