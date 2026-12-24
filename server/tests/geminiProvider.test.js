const mockGenerateContent = jest.fn();

jest.mock('@google/genai', () => ({
    GoogleGenAI: jest.fn().mockImplementation(() => ({
        models: {
            generateContent: mockGenerateContent
        }
    }))
}));

const originalApiKey = process.env.GEMINI_API_KEY;
process.env.GEMINI_API_KEY = 'test-gemini-api-key';

const { GoogleGenAI } = require('@google/genai');
const { generateText } = require('../aiProviders/geminiProvider');

describe('Gemini Provider', () => {
    beforeEach(() => {
        mockGenerateContent.mockClear();
    });

    afterAll(() => {
        if (originalApiKey === undefined) {
            delete process.env.GEMINI_API_KEY;
        } else {
            process.env.GEMINI_API_KEY = originalApiKey;
        }
    });

    test('initializes Gemini with the configured API key', () => {
        expect(GoogleGenAI).toHaveBeenCalledWith({
            apiKey: 'test-gemini-api-key'
        });
    });

    test('sends system and conversation messages correctly', async () => {
        mockGenerateContent.mockResolvedValue({
            text: '  Hello from Gemini  '
        });

        const messages = [
            { role: 'system', content: 'You are a cricket expert.' },
            { role: 'user', content: 'Who won the match?' },
            { role: 'assistant', content: 'India won.' },
            { role: 'system', content: 'Keep answers short.' }
        ];

        const result = await generateText(messages);

        expect(result).toBe('Hello from Gemini');

        expect(mockGenerateContent).toHaveBeenCalledWith({
            model: 'gemini-3.5-flash-lite',
            contents: [
                {
                    role: 'user',
                    parts: [{ text: 'Who won the match?' }]
                },
                {
                    role: 'model',
                    parts: [{ text: 'India won.' }]
                }
            ],
            config: {
                systemInstruction:
                    'You are a cricket expert.\n\nKeep answers short.',
                temperature: 0.5,
                maxOutputTokens: 1024
            }
        });
    });

    test('uses custom temperature and maxTokens', async () => {
        mockGenerateContent.mockResolvedValue({
            text: 'Custom response'
        });

        await generateText(
            [{ role: 'user', content: 'Explain cricket' }],
            {
                temperature: 0.8,
                maxTokens: 2048
            }
        );

        expect(mockGenerateContent).toHaveBeenCalledWith(
            expect.objectContaining({
                config: expect.objectContaining({
                    temperature: 0.8,
                    maxOutputTokens: 2048
                })
            })
        );
    });

    test('uses default options when options are empty', async () => {
        mockGenerateContent.mockResolvedValue({
            text: 'Response'
        });

        await generateText([
            { role: 'user', content: 'Hello' }
        ]);

        const request = mockGenerateContent.mock.calls[0][0];

        expect(request.config.temperature).toBe(0.5);
        expect(request.config.maxOutputTokens).toBe(1024);
    });

    test('uses zero temperature when explicitly provided', async () => {
        mockGenerateContent.mockResolvedValue({
            text: 'Response'
        });

        await generateText(
            [{ role: 'user', content: 'Hello' }],
            { temperature: 0 }
        );

        const request = mockGenerateContent.mock.calls[0][0];

        expect(request.config.temperature).toBe(0);
    });

    test('returns an empty string when response text is missing', async () => {
        mockGenerateContent.mockResolvedValue({});

        const result = await generateText([
            { role: 'user', content: 'Hello' }
        ]);

        expect(result).toBe('');
    });

    test('returns an empty string when response text is empty', async () => {
        mockGenerateContent.mockResolvedValue({
            text: '   '
        });

        const result = await generateText([
            { role: 'user', content: 'Hello' }
        ]);

        expect(result).toBe('');
    });

    test('joins multiple system messages with blank lines', async () => {
        mockGenerateContent.mockResolvedValue({
            text: 'Response'
        });

        await generateText([
            { role: 'system', content: 'First instruction' },
            { role: 'system', content: 'Second instruction' },
            { role: 'user', content: 'Question' }
        ]);

        const request = mockGenerateContent.mock.calls[0][0];

        expect(request.config.systemInstruction).toBe(
            'First instruction\n\nSecond instruction'
        );
    });

    test('uses an empty system instruction when no system message exists', async () => {
        mockGenerateContent.mockResolvedValue({
            text: 'Response'
        });

        await generateText([
            { role: 'user', content: 'Hello' }
        ]);

        const request = mockGenerateContent.mock.calls[0][0];

        expect(request.config.systemInstruction).toBe('');
    });

    test('propagates Gemini API errors', async () => {
        const error = new Error('Gemini API unavailable');

        mockGenerateContent.mockRejectedValue(error);

        await expect(
            generateText([
                { role: 'user', content: 'Hello' }
            ])
        ).rejects.toBe(error);
    });
});
