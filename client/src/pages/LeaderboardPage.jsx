import { useParams, Link } from 'react-router-dom';
import Navbar from '../components/Navbar';
import Leaderboard from '../components/Leaderboard';

function LeaderboardPage() {
    const { matchId } = useParams();

    return (
        <div className="min-h-screen bg-slate-950 text-white">
            <Navbar />

            <main className="mx-auto max-w-4xl space-y-6 px-4 py-8">
                <div>
                    <Link
                        to={`/matches/${matchId}`}
                        className="text-sm text-blue-400 hover:text-blue-300"
                    >
                        ← Back to Match
                    </Link>

                    <h1 className="mt-4 text-3xl font-bold">
                        Match Leaderboard
                    </h1>

                    <p className="mt-2 text-slate-400">
                        See who's leading the prediction competition.
                    </p>
                </div>

                <Leaderboard matchId={matchId} />
            </main>
        </div>
    );
}

export default LeaderboardPage;