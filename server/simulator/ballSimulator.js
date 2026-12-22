const { saveBall } = require('../services/ballService');

// Demo players
const batters = ['Rohit Sharma', 'Virat Kohli', 'KL Rahul', 'Suryakumar Yadav'];
const bowlers = ['Pat Cummins', 'Mitchell Starc', 'Josh Hazlewood'];

// Generate a random delivery
const generateDelivery = () => {
    const outcomes = [
        { runs: 0, extras: 0, extraType: 'none', isLegal: true, isWicket: false },
        { runs: 1, extras: 0, extraType: 'none', isLegal: true, isWicket: false },
        { runs: 2, extras: 0, extraType: 'none', isLegal: true, isWicket: false },
        { runs: 3, extras: 0, extraType: 'none', isLegal: true, isWicket: false },
        { runs: 4, extras: 0, extraType: 'none', isLegal: true, isWicket: false },
        { runs: 6, extras: 0, extraType: 'none', isLegal: true, isWicket: false },
        { runs: 0, extras: 1, extraType: 'wide', isLegal: false, isWicket: false },
        { runs: 0, extras: 1, extraType: 'no-ball', isLegal: false, isWicket: false },
        { runs: 0, extras: 0, extraType: 'none', isLegal: true, isWicket: true }
    ];

    const outcome = outcomes[
        Math.floor(Math.random() * outcomes.length)
    ];

    return {
        ...outcome,
        batter: batters[Math.floor(Math.random() * batters.length)],
        bowler: bowlers[Math.floor(Math.random() * bowlers.length)],
        wicketType: outcome.isWicket ? 'bowled' : null,
        commentary: 'A new delivery in the demo match!'
    };
};

// Start automatic simulator
const startSimulator = async (matchId) => {
    console.log(`Simulator started for match: ${matchId}`);

    while (true) {
        try {
            const delivery = generateDelivery();

            const ball = await saveBall(matchId, delivery);

            console.log(
                `Ball #${ball.seq}: ${ball.runs + ball.extras} runs`
            );
        } catch (error) {
            console.error('Simulator error:', error.message);
        }

        // Wait 2.5 seconds before next delivery
        await new Promise(resolve => setTimeout(resolve, 2500));
    }
};

module.exports = { startSimulator };
