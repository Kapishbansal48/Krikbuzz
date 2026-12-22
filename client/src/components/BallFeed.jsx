function BallFeed({ balls = [] }) {
    return (
        <section className="mt-8 rounded-2xl border border-slate-800 bg-slate-900 p-6">
            <h2 className="mb-5 text-xl font-bold text-white">
                Ball-by-Ball Commentary
            </h2>

            {balls.length === 0 ? (
                <p className="text-sm text-slate-400">
                    Waiting for the first delivery...
                </p>
            ) : (
                <div className="space-y-3">
                    {balls.map((ball) => (
                        <div
                            key={ball.seq}
                            className="flex items-center justify-between gap-4 rounded-xl bg-slate-800 p-4"
                        >
                            <div>
                                <p className="font-semibold text-white">
                                    {ball.batter} 
                                </p>

                                <p className="mt-1 text-sm text-slate-400">
                                    {ball.bowler} · {ball.commentary}
                                </p>
                            </div>

                            <span className="shrink-0 rounded-lg bg-slate-700 px-3 py-2 text-sm font-bold text-white">
                                {ball.isWicket
                                    ? 'W'
                                    : ball.extras > 0
                                    ? `${ball.runs + ball.extras} EX`
                                    : ball.runs}
                            </span>
                        </div>
                    ))}
                </div>
            )}
        </section>
    );
}

export default BallFeed;
