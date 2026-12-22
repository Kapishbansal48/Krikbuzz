const getProvider = (name) => {
    switch (name) {
        case 'groq':
            return require('../aiProviders/groqProvider');

        case 'gemini':
            return require('../aiProviders/geminiProvider');

        default:
            throw new Error(`Unsupported AI provider: ${name}`);
    }
};

const generateText = async (messages, options = {}) => {
    const primary = (process.env.AI_PROVIDER || 'gemini').toLowerCase();
    const fallback = primary === 'gemini' ? 'groq' : 'gemini';

    try {
        console.log(`AI Provider: Trying ${primary}`);
        return await getProvider(primary).generateText(messages, options);

    } catch (primaryError) {
        console.error(`${primary} failed:`, primaryError.message);

        if (process.env.AI_FALLBACK_ENABLED !== 'true') {
            throw primaryError;
        }

        console.log(`AI Provider: Trying fallback ${fallback}`);

        try {
            return await getProvider(fallback).generateText(messages, options);
        } catch (fallbackError) {
            console.error(`${fallback} failed:`, fallbackError.message);
            throw new Error('All AI providers are currently unavailable.');
        }
    }
};

module.exports = { generateText };