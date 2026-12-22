const { GoogleGenAI } = require('@google/genai');

const ai = new GoogleGenAI({
    apiKey: process.env.GEMINI_API_KEY
});

const generateText = async (messages, options = {}) => {
    const systemMessages = messages
        .filter(message => message.role === 'system')
        .map(message => message.content);

    const conversationMessages = messages
        .filter(message => message.role !== 'system')
        .map(message => ({
            role: message.role === 'assistant' ? 'model' : 'user',
            parts: [{ text: message.content }]
        }));

    const response = await ai.models.generateContent({
        model: 'gemini-3.5-flash-lite',
        contents: conversationMessages,
        config: {
            systemInstruction: systemMessages.join('\n\n'),
            temperature: options.temperature ?? 0.5,
            maxOutputTokens: options.maxTokens || 1024
        }
    });

    return response.text?.trim() || '';
};

module.exports = { generateText };