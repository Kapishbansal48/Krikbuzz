const Groq = require('groq-sdk');

const groq = new Groq({
    apiKey: process.env.GROQ_API_KEY
});

const generateText = async (messages, options = {}) => {
    const response = await groq.chat.completions.create({
        model: 'openai/gpt-oss-120b',
        messages,
        reasoning_effort: 'low',
        include_reasoning: false,
        max_completion_tokens: options.maxTokens || 1024,
        temperature: options.temperature ?? 0.5
    });

    return response.choices?.[0]?.message?.content?.trim() || '';
};

module.exports = { generateText };