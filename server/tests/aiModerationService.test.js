jest.mock('../aiProviders/geminiProvider', () => ({
    generateText: jest.fn()
}));

jest.mock('../aiProviders/groqProvider', () => ({
    generateText: jest.fn()
}));

const geminiProvider = require('../aiProviders/geminiProvider');
const groqProvider = require('../aiProviders/groqProvider');
const { moderateMessage } = require('../services/aiModerationService');

describe('AI Moderation Service', () => {
    beforeEach(() => {
        jest.clearAllMocks();

        process.env.AI_PROVIDER = 'gemini';
        process.env.AI_FALLBACK_ENABLED = 'false';
    });

    afterAll(() => {
        delete process.env.AI_PROVIDER;
        delete process.env.AI_FALLBACK_ENABLED;
    });

    test('allows a message when Gemini returns allowed true', async () => {
        geminiProvider.generateText.mockResolvedValue(
            '{"allowed": true}'
        );

        await expect(
            moderateMessage('Great six!')
        ).resolves.toBe(true);
    });

    test('blocks a message when Gemini returns allowed false', async () => {
        geminiProvider.generateText.mockResolvedValue(
            '{"allowed": false}'
        );

        await expect(
            moderateMessage('Abusive message')
        ).resolves.toBe(false);
    });

    test('uses the configured Groq provider', async () => {
        process.env.AI_PROVIDER = 'groq';

        groqProvider.generateText.mockResolvedValue(
            '{"allowed": true}'
        );

        await expect(
            moderateMessage('Good match')
        ).resolves.toBe(true);

        expect(groqProvider.generateText).toHaveBeenCalledTimes(1);
        expect(geminiProvider.generateText).not.toHaveBeenCalled();
    });

    test('uses Gemini as the default provider', async () => {
        delete process.env.AI_PROVIDER;

        geminiProvider.generateText.mockResolvedValue(
            '{"allowed": true}'
        );

        await moderateMessage('Nice shot');

        expect(geminiProvider.generateText).toHaveBeenCalledTimes(1);
    });

    test('passes the moderation prompt and user message to the provider', async () => {
        geminiProvider.generateText.mockResolvedValue(
            '{"allowed": true}'
        );

        await moderateMessage('Excellent batting');

        const [messages, options] =
            geminiProvider.generateText.mock.calls[0];

        expect(messages).toHaveLength(2);
        expect(messages[0].role).toBe('system');
        expect(messages[0].content).toContain('Hate speech');
        expect(messages[0].content).toContain('Normal cricket banter');
        expect(messages[1]).toEqual({
            role: 'user',
            content: 'Excellent batting'
        });

        expect(options).toEqual({
            temperature: 0,
            maxTokens: 128
        });
    });

    test('throws for an unsupported provider', async () => {
        process.env.AI_PROVIDER = 'unsupported';

        await expect(
            moderateMessage('Hello')
        ).rejects.toThrow('Unsupported moderation provider');

        expect(geminiProvider.generateText).not.toHaveBeenCalled();
        expect(groqProvider.generateText).not.toHaveBeenCalled();
    });

    test('fails closed when the provider returns invalid JSON', async () => {
        geminiProvider.generateText.mockResolvedValue(
            'This is not JSON'
        );

        await expect(
            moderateMessage('Hello')
        ).rejects.toThrow(
            'Message moderation is temporarily unavailable'
        );
    });

    test('fails closed when allowed is not a boolean', async () => {
        geminiProvider.generateText.mockResolvedValue(
            '{"allowed": "yes"}'
        );

        await expect(
            moderateMessage('Hello')
        ).rejects.toThrow(
            'Message moderation is temporarily unavailable'
        );
    });

    test('fails closed when the provider throws an error', async () => {
        geminiProvider.generateText.mockRejectedValue(
            new Error('Gemini unavailable')
        );

        await expect(
            moderateMessage('Hello')
        ).rejects.toThrow(
            'Message moderation is temporarily unavailable'
        );
    });

    test('does not use fallback when fallback is disabled', async () => {
        geminiProvider.generateText.mockRejectedValue(
            new Error('Gemini unavailable')
        );

        await expect(
            moderateMessage('Hello')
        ).rejects.toThrow(
            'Message moderation is temporarily unavailable'
        );

        expect(groqProvider.generateText).not.toHaveBeenCalled();
    });

    test('uses Groq fallback when Gemini fails and fallback is enabled', async () => {
        process.env.AI_FALLBACK_ENABLED = 'true';

        geminiProvider.generateText.mockRejectedValue(
            new Error('Gemini unavailable')
        );

        groqProvider.generateText.mockResolvedValue(
            '{"allowed": true}'
        );

        await expect(
            moderateMessage('Good cricket')
        ).resolves.toBe(true);

        expect(geminiProvider.generateText).toHaveBeenCalledTimes(1);
        expect(groqProvider.generateText).toHaveBeenCalledTimes(1);
    });

    test('uses Gemini fallback when Groq fails and fallback is enabled', async () => {
        process.env.AI_PROVIDER = 'groq';
        process.env.AI_FALLBACK_ENABLED = 'true';

        groqProvider.generateText.mockRejectedValue(
            new Error('Groq unavailable')
        );

        geminiProvider.generateText.mockResolvedValue(
            '{"allowed": false}'
        );

        await expect(
            moderateMessage('Abusive content')
        ).resolves.toBe(false);

        expect(groqProvider.generateText).toHaveBeenCalledTimes(1);
        expect(geminiProvider.generateText).toHaveBeenCalledTimes(1);
    });

    test('fails closed when both providers fail', async () => {
        process.env.AI_FALLBACK_ENABLED = 'true';

        geminiProvider.generateText.mockRejectedValue(
            new Error('Gemini unavailable')
        );

        groqProvider.generateText.mockRejectedValue(
            new Error('Groq unavailable')
        );

        await expect(
            moderateMessage('Hello')
        ).rejects.toThrow(
            'Message moderation is temporarily unavailable'
        );
    });

    test('fails closed when fallback also returns invalid JSON', async () => {
        process.env.AI_FALLBACK_ENABLED = 'true';

        geminiProvider.generateText.mockRejectedValue(
            new Error('Gemini unavailable')
        );

        groqProvider.generateText.mockResolvedValue(
            'invalid response'
        );

        await expect(
            moderateMessage('Hello')
        ).rejects.toThrow(
            'Message moderation is temporarily unavailable'
        );
    });
});