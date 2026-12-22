import { Link } from 'react-router-dom';

function MatchCard({ match }) {
    const completedOvers = Math.floor(match.legalBalls / 6);
    const remainingBalls = match.legalBalls % 6;

    return (
        <Link
            to={`/matches/${match.matchId}`}
            className="block rounded-xl border border-slate-800 bg-slate-900 p-5 transition hover:border-green-500 hover:bg-slate-800"
        >
            <div className="mb-4 flex items-center justify-between">
                <span className="text-sm font-semibold text-slate-400">
                    {match.status.toUpperCase()}
                </span>

                {match.status === 'live' && (
                    <span className="rounded-full bg-red-500/10 px-3 py-1 text-xs font-semibold text-red-400">
                        LIVE
                    </span>
                )}
            </div>

            <div className="flex items-center justify-between gap-4">
                <div>
                    <h3 className="text-lg font-bold text-white">
                        {match.team1.shortName}
                    </h3>

                    <p className="text-sm text-slate-400">
                        {match.team1.name}
                    </p>
                </div>

                <div className="text-right">
                    <h3 className="text-lg font-bold text-white">
                        {match.runs}/{match.wickets}
                    </h3>

                    <p className="text-sm text-slate-400">
                        {completedOvers}.{remainingBalls} Overs
                    </p>
                </div>
            </div>

            <div className="my-4 border-t border-slate-800"></div>

            <div className="flex items-center justify-between">
                <span className="font-semibold text-white">
                    {match.team2.shortName}
                </span>

                <span className="text-sm text-slate-500">
                    View Match →
                </span>
            </div>
        </Link>
    );
}

export default MatchCard;
