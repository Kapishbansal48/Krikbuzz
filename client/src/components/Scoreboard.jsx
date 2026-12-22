function Scoreboard({ match }) {
    if (!match) {
        return (
            <div className="rounded-2xl bg-slate-900 p-8 text-center text-slate-400">
                No match selected.
            </div>
        );
    }

    const overs = `${Math.floor(match.legalBalls / 6)}.${match.legalBalls % 6}`;

    const runRate = match.legalBalls === 0
        ? 0
        : (match.runs / (match.legalBalls / 6)).toFixed(2);

    return (
        <section className="rounded-2xl border border-slate-800 bg-slate-900 p-6">

            {/* Match Header */}
            <div className="mb-6 flex items-center justify-between">
                <div>
                    <p className="text-sm text-slate-400">
                        LIVE MATCH
                    </p>

                    <h2 className="mt-1 text-xl font-bold text-white">
                        {match.team1.shortName} vs {match.team2.shortName}
                    </h2>
                </div>

                <span className="rounded-full bg-green-500/10 px-3 py-1 text-xs font-semibold text-green-400">
                    ● LIVE
                </span>
            </div>

            {/* Score */}
            <div className="py-6 text-center">
                <h1 className="text-6xl font-extrabold tracking-tight text-white">
                    {match.runs}/{match.wickets}
                </h1>

                <p className="mt-3 text-lg text-slate-400">
                    {match.battingTeam} batting
                </p>

                <p className="mt-2 text-sm text-slate-500">
                    Overs: {overs}
                </p>
            </div>

            {/* Match Statistics */}
            <div className="mt-6 grid grid-cols-2 gap-4 border-t border-slate-800 pt-6">

                <div className="rounded-xl bg-slate-800/70 p-4 text-center">
                    <p className="text-sm text-slate-400">
                        Run Rate
                    </p>

                    <p className="mt-2 text-2xl font-bold text-green-400">
                        {runRate}
                    </p>
                </div>

                <div className="rounded-xl bg-slate-800/70 p-4 text-center">
                    <p className="text-sm text-slate-400">
                        Legal Balls
                    </p>

                    <p className="mt-2 text-2xl font-bold text-white">
                        {match.legalBalls}
                    </p>
                </div>

            </div>
        </section>
    );
}

export default Scoreboard;
