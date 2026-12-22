require('dotenv').config();

const { generateCommentary } = require('./services/aiService');

const testAI = async () => {
    const ball = {
        batter: 'Virat Kohli',
        bowler: 'Pat Cummins',
        runs: 4,
        extras: 0,
        extraType: 'none',
        isWicket: false,
        wicketType: null
    };

    const commentary = await generateCommentary(ball);

    console.log('Generated Commentary:');
    console.log(commentary);
};

testAI();