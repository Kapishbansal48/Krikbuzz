const Groq = require('groq-sdk');
// const Commentary = require('../models/Commentary');
const { generateText } = require('./aiProvider');
const Commentary = require('../models/Commentary');

let lastGroqRequestAt = 0;

const GROQ_MIN_INTERVAL_MS = 7000;

// const groq = new Groq({
//     apiKey: process.env.GROQ_API_KEY
// });

const generateFallbackCommentary = (ball) => {
    const totalRuns = ball.runs + ball.extras;

    if (ball.isWicket) {
        return `WICKET! ${ball.batter} is dismissed by ${ball.bowler}!`;
    }

    if (totalRuns === 0) {
        return `${ball.bowler} keeps things tight. No runs scored.`;
    }

    if (totalRuns >= 4) {
        return `${ball.batter} scores ${totalRuns} runs off ${ball.bowler}!`;
    }

    return `${ball.batter} takes ${totalRuns} run(s) against ${ball.bowler}.`;
};

const generateCommentary = async (ball) => {
    try {
        const messages = [
            {
                role: 'system',
                content: `
                    You are a professional cricket commentator.
                    Generate exciting, natural cricket commentary.
                    Use only the delivery information provided.
                    Do not invent match events or statistics.
                    Keep commentary under 30 words.
                `
            },
            {
                role: 'user',
                content: JSON.stringify({
                    batter: ball.batter,
                    bowler: ball.bowler,
                    runs: ball.runs,
                    extras: ball.extras,
                    extraType: ball.extraType,
                    isWicket: ball.isWicket,
                    wicketType: ball.wicketType
                })
            }
        ];

        const answer = await generateText(messages, {
            temperature: 0.6,
            maxTokens: 1024
        });

        return answer || generateFallbackCommentary(ball);

    } catch (error) {
        console.error('AI Commentary Error:', error.message);
        return generateFallbackCommentary(ball);
    }
};


const generateAndSaveCommentary = async (ball) => {
    try {
        const now = Date.now();

        const isImportantEvent =
            ball.isWicket ||
            ball.runs === 4 ||
            ball.runs === 6;

        let commentaryText;

        if (
            isImportantEvent &&
            now - lastGroqRequestAt >= GROQ_MIN_INTERVAL_MS
        ) {
            lastGroqRequestAt = now;
            commentaryText = await generateCommentary(ball);
        } else {
            commentaryText = generateFallbackCommentary(ball);
        }

        // If Groq fails or returns empty text, use fallback.
        if (
            !commentaryText ||
            commentaryText === 'Commentary temporarily unavailable.'
        ) {
            commentaryText = generateFallbackCommentary(ball);
        }

        await Commentary.findOneAndUpdate(
            {
                matchId: ball.matchId,
                seq: ball.seq
            },
            {
                matchId: ball.matchId,
                innings: ball.innings,
                seq: ball.seq,
                text: commentaryText,
                status: 'completed'
            },
            {
                upsert: true,
                returnDocument: 'after',
                setDefaultsOnInsert: true
            }
        );

        console.log(`Commentary saved for ball ${ball.seq}`);

    } catch (error) {
        console.error(
            `Commentary save error for ball ${ball.seq}:`,
            error.message
        );
    }
};

const answerMatchQuestion = async (question, matchContext) => {
    try {
        const answer = await generateText([
        {
            role: 'system',
            content: `
                You are Krikbuzz Live's cricket match assistant.

                Answer using ONLY the match data supplied.

                Never invent statistics or match events.
                If information is unavailable, clearly say so.
                Keep answers concise.
            `
        },
        {
            role: 'user',
            content: JSON.stringify({
                question,
                matchContext
            })
        }
    ], {
        temperature: 0.2,
        maxTokens: 1024
    });

    return answer || 'I could not generate an answer. Please try again.';

    } catch (error) {
        console.error('Ask Match AI Error:', error.message);
        throw new Error('AI service is temporarily unavailable.');
    }
};

module.exports = {
    generateCommentary,
    generateAndSaveCommentary,
    answerMatchQuestion
};
