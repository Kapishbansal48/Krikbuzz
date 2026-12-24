const mockCreateCompletion = jest.fn();

jest.mock('groq-sdk', () => {
    return jest.fn().mockImplementation(() => ({
        chat: {
            completions: {
                create: mockCreateCompletion
            }
        }
    }));
});

const originalApiKey = process.env.GROQ_API_KEY;
process.env.GROQ_API_KEY = 'test-groq-api-key';

const Groq = require('groq-sdk');
const { generateText } = require('../aiProviders/groqProvider');

describe('Groq Provider', () => {
    beforeEach(() => {
        mockCreateCompletion.mockClear();
    });

    afterAll(() => {
        if (originalApiKey === undefined) {
            delete process.env.GROQ_API_KEY;
        } else {
            process.env.GROQ_API_KEY = originalApiKey;
        }
    });

    test('initializes Groq with the configured API key', () => {
        expect(Groq).toHaveBeenCalledWith({
            apiKey: 'test-groq-api-key'
        });
    });

    test('sends messages to Groq with default options', async () => {
        mockCreateCompletion.mockResolvedValue({
            choices: [
                {
                    message: {
                        content: '  Hello from Groq  '
                    }
                }
            ]
        });

        const messages = [
            { role: 'user', content: 'Hello' }
        ];

        const result = await generateText(messages);

        expect(result).toBe('Hello from Groq');

        expect(mockCreateCompletion).toHaveBeenCalledWith({
            model: 'openai/gpt-oss-120b',
            messages,
            reasoning_effort: 'low',
            include_reasoning: false,
            max_completion_tokens: 1024,
            temperature: 0.5
        });
    });

    test('uses custom temperature and maxTokens', async () => {
        mockCreateCompletion.mockResolvedValue({
            choices: [
                {
                    message: {
                        content: 'Custom response'
                    }
                }
            ]
        });

        const messages = [
            { role: 'user', content: 'Explain cricket' }
        ];

        await generateText(messages, {
            temperature: 0.8,
            maxTokens: 2048
        });

        expect(mockCreateCompletion).toHaveBeenCalledWith(
            expect.objectContaining({
                messages,
                temperature: 0.8,
                max_completion_tokens: 2048
            })
        );
    });

    test('uses zero temperature when explicitly provided', async () => {
        mockCreateCompletion.mockResolvedValue({
            choices: [
                {
                    message: {
                        content: 'Response'
                    }
                }
            ]
        });

        await generateText(
            [{ role: 'user', content: 'Hello' }],
            { temperature: 0 }
        );

        const request = mockCreateCompletion.mock.calls[0][0];

        expect(request.temperature).toBe(0);
    });

    test('uses default max tokens when maxTokens is zero', async () => {
        mockCreateCompletion.mockResolvedValue({
            choices: [
                {
                    message: {
                        content: 'Response'
                    }
                }
            ]
        });

        await generateText(
            [{ role: 'user', content: 'Hello' }],
            { maxTokens: 0 }
        );

        const request = mockCreateCompletion.mock.calls[0][0];

        expect(request.max_completion_tokens).toBe(1024);
    });

    test('returns an empty string when choices are missing', async () => {
        mockCreateCompletion.mockResolvedValue({});

        const result = await generateText([
            { role: 'user', content: 'Hello' }
        ]);

        expect(result).toBe('');
    });

    test('returns an empty string when message content is missing', async () => {
        mockCreateCompletion.mockResolvedValue({
            choices: [{}]
        });

        const result = await generateText([
            { role: 'user', content: 'Hello' }
        ]);

        expect(result).toBe('');
    });

    test('returns an empty string when message content is null', async () => {
        mockCreateCompletion.mockResolvedValue({
            choices: [
                {
                    message: {
                        content: null
                    }
                }
            ]
        });

        const result = await generateText([
            { role: 'user', content: 'Hello' }
        ]);

        expect(result).toBe('');
    });

    test('returns an empty string when response content is empty', async () => {
        mockCreateCompletion.mockResolvedValue({
            choices: [
                {
                    message: {
                        content: '   '
                    }
                }
            ]
        });

        const result = await generateText([
            { role: 'user', content: 'Hello' }
        ]);

        expect(result).toBe('');
    });

    test('propagates Groq API errors', async () => {
        const error = new Error('Groq API unavailable');

        mockCreateCompletion.mockRejectedValue(error);

        await expect(
            generateText([
                { role: 'user', content: 'Hello' }
            ])
        ).rejects.toBe(error);
    });
});
