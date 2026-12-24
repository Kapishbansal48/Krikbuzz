jest.mock('../aiProviders/geminiProvider', () => ({
    generateText: jest.fn()
}));

jest.mock('../aiProviders/groqProvider', () => ({
    generateText: jest.fn()
}));

const geminiProvider = require('../aiProviders/geminiProvider');
const groqProvider = require('../aiProviders/groqProvider');

const { generateText } = require('../services/aiProvider');

describe('generateText', () => {
    const messages = [
        { role: 'user', content: 'Hello' }
    ];

    const options = {
        temperature: 0.5
    };

    let originalProvider;
    let originalFallback;
    let consoleLogSpy;
    let consoleErrorSpy;

    beforeEach(() => {
        jest.resetAllMocks();

        originalProvider = process.env.AI_PROVIDER;
        originalFallback = process.env.AI_FALLBACK_ENABLED;

        consoleLogSpy = jest.spyOn(console, 'log')
            .mockImplementation(() => {});

        consoleErrorSpy = jest.spyOn(console, 'error')
            .mockImplementation(() => {});
    });

    afterEach(() => {
        if (originalProvider === undefined) {
            delete process.env.AI_PROVIDER;
        } else {
            process.env.AI_PROVIDER = originalProvider;
        }

        if (originalFallback === undefined) {
            delete process.env.AI_FALLBACK_ENABLED;
        } else {
            process.env.AI_FALLBACK_ENABLED = originalFallback;
        }

        consoleLogSpy.mockRestore();
        consoleErrorSpy.mockRestore();
    });

    test('should use Gemini by default', async () => {
        delete process.env.AI_PROVIDER;

        geminiProvider.generateText.mockResolvedValue('Gemini response');

        const result = await generateText(messages, options);

        expect(result).toBe('Gemini response');

        expect(geminiProvider.generateText).toHaveBeenCalledWith(
            messages,
            options
        );

        expect(groqProvider.generateText).not.toHaveBeenCalled();
    });

    test('should use the configured Gemini provider', async () => {
        process.env.AI_PROVIDER = 'gemini';

        geminiProvider.generateText.mockResolvedValue('Gemini response');

        const result = await generateText(messages, options);

        expect(result).toBe('Gemini response');
        expect(geminiProvider.generateText).toHaveBeenCalledTimes(1);
    });

    test('should use Groq when configured as primary provider', async () => {
        process.env.AI_PROVIDER = 'groq';

        groqProvider.generateText.mockResolvedValue('Groq response');

        const result = await generateText(messages, options);

        expect(result).toBe('Groq response');

        expect(groqProvider.generateText).toHaveBeenCalledWith(
            messages,
            options
        );

        expect(geminiProvider.generateText).not.toHaveBeenCalled();
    });

    test('should fallback to Groq when Gemini fails', async () => {
        process.env.AI_PROVIDER = 'gemini';
        process.env.AI_FALLBACK_ENABLED = 'true';

        geminiProvider.generateText.mockRejectedValue(
            new Error('Gemini unavailable')
        );

        groqProvider.generateText.mockResolvedValue('Groq fallback response');

        const result = await generateText(messages, options);

        expect(result).toBe('Groq fallback response');

        expect(geminiProvider.generateText).toHaveBeenCalledTimes(1);
        expect(groqProvider.generateText).toHaveBeenCalledTimes(1);
    });

    test('should fallback to Gemini when Groq fails', async () => {
        process.env.AI_PROVIDER = 'groq';
        process.env.AI_FALLBACK_ENABLED = 'true';

        groqProvider.generateText.mockRejectedValue(
            new Error('Groq unavailable')
        );

        geminiProvider.generateText.mockResolvedValue('Gemini fallback response');

        const result = await generateText(messages, options);

        expect(result).toBe('Gemini fallback response');

        expect(groqProvider.generateText).toHaveBeenCalledTimes(1);
        expect(geminiProvider.generateText).toHaveBeenCalledTimes(1);
    });

    test('should rethrow primary error when fallback is disabled', async () => {
        process.env.AI_PROVIDER = 'gemini';
        process.env.AI_FALLBACK_ENABLED = 'false';

        const error = new Error('Gemini unavailable');

        geminiProvider.generateText.mockRejectedValue(error);

        await expect(
            generateText(messages, options)
        ).rejects.toBe(error);

        expect(groqProvider.generateText).not.toHaveBeenCalled();
    });

    test('should throw a generic error when both providers fail', async () => {
        process.env.AI_PROVIDER = 'gemini';
        process.env.AI_FALLBACK_ENABLED = 'true';

        geminiProvider.generateText.mockRejectedValue(
            new Error('Gemini unavailable')
        );

        groqProvider.generateText.mockRejectedValue(
            new Error('Groq unavailable')
        );

        await expect(
            generateText(messages, options)
        ).rejects.toThrow(
            'All AI providers are currently unavailable.'
        );
    });

    test('should throw when the configured provider is unsupported and fallback is disabled', async () => {
        process.env.AI_PROVIDER = 'unknown';
        process.env.AI_FALLBACK_ENABLED = 'false';

        await expect(
            generateText(messages, options)
        ).rejects.toThrow('Unsupported AI provider: unknown');

        expect(geminiProvider.generateText).not.toHaveBeenCalled();
        expect(groqProvider.generateText).not.toHaveBeenCalled();
    });

    test('should pass options to the fallback provider', async () => {
        process.env.AI_PROVIDER = 'gemini';
        process.env.AI_FALLBACK_ENABLED = 'true';

        geminiProvider.generateText.mockRejectedValue(
            new Error('Gemini unavailable')
        );

        groqProvider.generateText.mockResolvedValue('Fallback response');

        await generateText(messages, options);

        expect(groqProvider.generateText).toHaveBeenCalledWith(
            messages,
            options
        );
    });
});
