import { useAuth } from '../context/AuthContext';
import { useCallback, useEffect, useRef, useState } from 'react';
import { getLeaderboard } from '../services/api';

function Leaderboard({ matchId }) {
    const [players, setPlayers] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState('');
    const [lastUpdated, setLastUpdated] = useState(null);

    const { user } = useAuth();
    const isFetchingRef = useRef(false);
    const playersRef = useRef([]);

    const fetchLeaderboard = useCallback(async ({ showLoading = true } = {}) => {
        if (isFetchingRef.current) return;

        isFetchingRef.current = true;

        try {
            if (showLoading) setLoading(true);
            setError('');

            const data = await getLeaderboard(matchId);

            const updatedPlayers = data.leaderboard || [];

            playersRef.current = updatedPlayers;
            setPlayers(updatedPlayers);
            
            setLastUpdated(new Date());
        } catch (error) {
            console.error('Leaderboard fetch error:', error);

            if (playersRef.current.length === 0) {
                setError(error.message || 'Failed to load leaderboard.');
            }
        } finally {
            isFetchingRef.current = false;

            if (showLoading) {
                setLoading(false);
            }
        }
    }, [matchId]);

    useEffect(() => {
        if (!matchId) return;

        fetchLeaderboard();

        const interval = setInterval(() => {
            fetchLeaderboard({ showLoading: false });
        }, 15000);

        return () => clearInterval(interval);
    }, [matchId, fetchLeaderboard]);

    // Leaderboard statistics
    const totalParticipants = players.length;

    const highestScore = players.length
        ? players[0].points
        : 0;

    const totalPointsAwarded = players.reduce(
        (total, player) => total + player.points,
        0
    );

    return (
        <section
            id="leaderboard"
            aria-labelledby="leaderboard-title"
            className="rounded-xl border border-slate-800 bg-slate-900 p-5"
        >
            {/* Heading and Refresh Button */}
            <div className="mb-3 flex items-center justify-between gap-3">
                <h2
                    id="leaderboard-title"
                    className="text-xl font-bold text-white"
                >
                    🏆 Leaderboard
                </h2>

                <button
                    type="button"
                    onClick={() => fetchLeaderboard()}
                    disabled={loading}
                    className="rounded-lg bg-slate-700 px-4 py-2 text-sm hover:bg-slate-600 disabled:cursor-not-allowed disabled:opacity-50 focus:outline-none focus:ring-2 focus:ring-green-400"
                >
                    {loading ? 'Refreshing...' : 'Refresh'}
                </button>
            </div>

            {/* Last Updated */}
            {lastUpdated && (
                <p
                    className="mb-4 text-xs text-slate-500"
                    aria-live="polite"
                >
                    Last updated: {lastUpdated.toLocaleTimeString()}
                </p>
            )}

            {/* Leaderboard Summary */}
            <div className="mb-5 grid grid-cols-1 gap-3 sm:grid-cols-3">
                <div className="rounded-lg bg-slate-800 p-4">
                    <p className="text-sm text-slate-400">
                        Participants
                    </p>
                    <p className="mt-1 text-2xl font-bold text-white">
                        {totalParticipants}
                    </p>
                </div>

                <div className="rounded-lg bg-slate-800 p-4">
                    <p className="text-sm text-slate-400">
                        Highest Score
                    </p>
                    <p className="mt-1 text-2xl font-bold text-yellow-400">
                        {highestScore}
                    </p>
                </div>

                <div className="rounded-lg bg-slate-800 p-4">
                    <p className="text-sm text-slate-400">
                        Total Points
                    </p>
                    <p className="mt-1 text-2xl font-bold text-green-400">
                        {totalPointsAwarded}
                    </p>
                </div>
            </div>

            {/* Loading State */}
            {loading && (
                <p
                    role="status"
                    aria-live="polite"
                    className="text-slate-400"
                >
                    Loading leaderboard...
                </p>
            )}

            {/* Error State */}
            {error && (
                <div className="rounded-lg bg-red-500/10 p-3">
                    <p role="alert" className="text-sm text-red-400">
                        {error}
                    </p>

                    <button
                        type="button"
                        onClick={() => fetchLeaderboard()}
                        className="mt-2 text-sm font-semibold text-red-300 underline"
                    >
                        Try again
                    </button>
                </div>
            )}

            {/* Empty State */}
            {!loading && !error && players.length === 0 && (
                <p className="text-slate-400">
                    No predictions scored yet. Be the first to earn points!
                </p>
            )}

            {/* Player Rankings */}
            {!loading && !error && players.length > 0 && (
                <div
                    role="list"
                    aria-label="Match leaderboard rankings"
                    className="space-y-3"
                >
                    {players.map((player, index) => {
                        const isCurrentUser =
                            player.userId === user?.id ||
                            player.userId === user?._id;

                        return (
                            <div
                                key={player.userId}
                                role="listitem"
                                className={`flex items-center justify-between gap-3 rounded-lg border p-4 ${
                                    isCurrentUser
                                        ? 'border-green-500 bg-green-500/10'
                                        : 'border-slate-800 bg-slate-800'
                                }`}
                            >
                                <div className="flex min-w-0 items-center gap-3">
                                    <span
                                        aria-label={`Rank ${index + 1}`}
                                        className="min-w-8 font-bold text-yellow-400"
                                    >
                                        {index === 0
                                            ? '🥇'
                                            : index === 1
                                            ? '🥈'
                                            : index === 2
                                            ? '🥉'
                                            : `#${index + 1}`}
                                    </span>

                                    <span className="truncate text-white">
                                        {player.name}
                                    </span>

                                    {isCurrentUser && (
                                        <span className="shrink-0 text-xs font-semibold text-green-400">
                                            (You)
                                        </span>
                                    )}
                                </div>

                                <span className="shrink-0 font-bold text-yellow-400">
                                    {player.points} pts
                                </span>
                            </div>
                        );
                    })}
                </div>
            )}
        </section>
    );
}

export default Leaderboard;
