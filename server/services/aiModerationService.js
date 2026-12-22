require('dotenv').config({ path: require('path').join(__dirname, '../.env') });
const geminiProvider = require('../aiProviders/geminiProvider');
const groqProvider = require('../aiProviders/groqProvider');

const moderationPrompt = `
You are a chat moderation assistant for a cricket application.

Check whether the message contains:
- Hate speech
- Threats or harassment
- Severe personal abuse
- Explicit sexual content
- Dangerous or violent encouragement

Normal cricket banter, friendly teasing and criticism are allowed.

Return ONLY valid JSON in this exact format:
{"allowed": true}
or
{"allowed": false}
`;

const parseModerationResult = (output) => {
    const result = JSON.parse(output);

    if (typeof result.allowed !== 'boolean') {
        throw new Error('Invalid moderation response');
    }

    return result.allowed;
};

const moderateMessage = async (message) => {
    const providers = {
        gemini: geminiProvider,
        groq: groqProvider
    };

    const primary = (process.env.AI_PROVIDER || 'gemini').toLowerCase();
    const fallbackEnabled =
        process.env.AI_FALLBACK_ENABLED === 'true';

    if (!providers[primary]) {
        throw new Error('Unsupported moderation provider');
    }

    const providerOrder = [primary];

    if (fallbackEnabled) {
        const fallback = primary === 'gemini' ? 'groq' : 'gemini';
        providerOrder.push(fallback);
    }

    const messages = [
        {
            role: 'system',
            content: moderationPrompt
        },
        {
            role: 'user',
            content: message
        }
    ];

    for (const providerName of providerOrder) {
        try {
            console.log(`AI Moderation: Trying ${providerName}`);

            const output = await providers[providerName].generateText(
                messages,
                {
                    temperature: 0,
                    maxTokens: 128
                }
            );

            const allowed = parseModerationResult(output);

            console.log(`AI Moderation completed using ${providerName}`);

            return allowed;

        } catch (error) {
            console.error(
                `AI Moderation ${providerName} failed:`,
                error.message
            );
        }
    }

    // Fail closed: never publish an unmoderated message.
    throw new Error(
        'Message moderation is temporarily unavailable'
    );
};

module.exports = { moderateMessage };
