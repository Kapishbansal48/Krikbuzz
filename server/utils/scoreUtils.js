const calculateScore = (match) => {
    const legalBalls = match.legalBalls || 0;
    const runs = match.runs || 0;
    const wickets = match.wickets || 0;

    const completedOvers = Math.floor(legalBalls / 6);
    const remainingBalls = legalBalls % 6;

    const overs = `${completedOvers}.${remainingBalls}`;

    const runRate = legalBalls === 0
        ? 0
        : (runs / (legalBalls / 6));

    return {
        runs,
        wickets,
        overs,
        legalBalls,
        runRate: Number(runRate.toFixed(2))
    };
};

module.exports = { calculateScore };
