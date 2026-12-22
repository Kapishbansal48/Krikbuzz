const Groq = require('groq-sdk');

const groq = new Groq({
    apiKey: process.env.GROQ_API_KEY
});

const moderateMessage = async (message) => {
    try {
        const response = await groq.chat.completions.create({
            // model: 'llama-3.3-70b-versatile',
            model: 'openai/gpt-oss-120b',
            messages: [
                {
                    role: 'system',
                    content: `
You are a chat moderation assistant for a cricket application.

Check whether the message contains:
- Hate speech
- Threats or harassment
- Severe personal abuse
- Explicit sexual content
- Dangerous or violent encouragement

Normal cricket banter, friendly teasing and criticism are allowed.

Return ONLY valid JSON:
{"allowed": true}
or
{"allowed": false}
`
                },
                {
                    role: 'user',
                    content: message
                }
            ],
            temperature: 0,
            response_format: {
                type: 'json_object'
            }
        });

        const result = JSON.parse(
            response.choices[0].message.content
        );

        return result.allowed === true;

    } catch (error) {
        console.error('AI moderation error:', error.message);

        // Fail closed: don't publish messages if moderation fails.
        throw new Error('Message moderation is temporarily unavailable');
    }
};

module.exports = { moderateMessage };