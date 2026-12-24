import { useAuth } from '../context/useAuth';
import { useCallback, useEffect, useRef, useState } from 'react';
import { getLeaderboard } from '../services/api';

function Leaderboard({ matchId }) {
    const { user } = useAuth();

    const [players, setPlayers] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState('');
    const [lastUpdated, setLastUpdated] = useState(null);

    const isFetchingRef = useRef(false);
    const playersRef = useRef([]);

    const fetchLeaderboard = useCallback(async ({ showLoading = true } = {}) => {
        if (isFetchingRef.current) return;

        isFetchingRef.current = true;

        try {
            const data = await getLeaderboard(matchId);

            const leaderboard = data?.leaderboard || data?.players || [];

            playersRef.current = leaderboard;
            setPlayers(leaderboard);
            setError('');
            setLastUpdated(new Date());
        } catch (err) {
            console.error('Leaderboard fetch error:', err);

            setError(
                err.response?.data?.message ||
                'Unable to load leaderboard. Please try again.'
            );
        } finally {
            isFetchingRef.current = false;

            if (showLoading) {
                setLoading(false);
            }
        }
    }, [matchId]);

    useEffect(() => {
        if (!matchId) {
            setPlayers([]);
            setLoading(false);
            return undefined;
        }

        fetchLeaderboard();

        const interval = setInterval(() => {
            fetchLeaderboard({ showLoading: false });
        }, 15000);

        return () => clearInterval(interval);
    }, [matchId, fetchLeaderboard]);

    const handleRefresh = () => {
        if (isFetchingRef.current) return;

        setLoading(true);
        fetchLeaderboard();
    };

    const currentUser = players.find(
        (player) =>
            player.userId === user?._id ||
            player.user?._id === user?._id ||
            player.username === user?.username
    );

    if (!matchId) {
        return (
            <div className="rounded-xl bg-gray-900 p-5 text-center text-gray-400">
                Select a match to view the leaderboard.
            </div>
        );
    }

    return (
        <div className="rounded-xl bg-gray-900 p-5 text-white">
            <div className="mb-4 flex items-center justify-between">
                <div>
                    <h2 className="text-xl font-bold">Leaderboard</h2>

                    {lastUpdated && (
                        <p className="mt-1 text-xs text-gray-400">
                            Updated at {lastUpdated.toLocaleTimeString()}
                        </p>
                    )}
                </div>

                <button
                    type="button"
                    onClick={handleRefresh}
                    disabled={loading}
                    className="rounded-lg bg-blue-600 px-3 py-2 text-sm font-medium transition hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-50"
                >
                    {loading ? 'Loading...' : 'Refresh'}
                </button>
            </div>

            {loading && players.length === 0 ? (
                <div className="py-8 text-center text-gray-400">
                    Loading leaderboard...
                </div>
            ) : error && players.length === 0 ? (
                <div className="py-6 text-center">
                    <p className="mb-3 text-sm text-red-400">{error}</p>

                    <button
                        type="button"
                        onClick={handleRefresh}
                        className="rounded-lg bg-blue-600 px-4 py-2 text-sm hover:bg-blue-700"
                    >
                        Try again
                    </button>
                </div>
            ) : players.length === 0 ? (
                <div className="py-8 text-center text-gray-400">
                    No leaderboard data available yet.
                </div>
            ) : (
                <>
                    {currentUser && (
                        <div className="mb-4 rounded-lg border border-blue-500/40 bg-blue-500/10 p-3">
                            <p className="text-xs font-semibold uppercase tracking-wide text-blue-400">
                                Your Ranking
                            </p>

                            <div className="mt-1 flex items-center justify-between">
                                <span className="font-medium">
                                    {currentUser.username ||
                                        currentUser.user?.username ||
                                        'You'}
                                </span>

                                <span className="font-bold text-blue-400">
                                    #{currentUser.rank}
                                </span>
                            </div>
                        </div>
                    )}

                    <div className="overflow-x-auto">
                        <table className="w-full text-left text-sm">
                            <thead>
                                <tr className="border-b border-gray-700 text-gray-400">
                                    <th className="px-3 py-3">Rank</th>
                                    <th className="px-3 py-3">Player</th>
                                    <th className="px-3 py-3 text-right">
                                        Points
                                    </th>
                                </tr>
                            </thead>

                            <tbody>
                                {players.map((player, index) => {
                                    const playerId =
                                        player.userId ||
                                        player.user?._id ||
                                        player._id;

                                    const isCurrentUser =
                                        playerId === user?._id ||
                                        player.username === user?.username;

                                    return (
                                        <tr
                                            key={playerId || index}
                                            className={`border-b border-gray-800 last:border-0 ${
                                                isCurrentUser
                                                    ? 'bg-blue-500/10'
                                                    : 'hover:bg-gray-800/60'
                                            }`}
                                        >
                                            <td className="px-3 py-3 font-semibold">
                                                {player.rank ?? index + 1}
                                            </td>

                                            <td className="px-3 py-3">
                                                <span className="font-medium">
                                                    {player.username ||
                                                        player.user?.username ||
                                                        'Anonymous'}
                                                </span>

                                                {isCurrentUser && (
                                                    <span className="ml-2 text-xs text-blue-400">
                                                        You
                                                    </span>
                                                )}
                                            </td>

                                            <td className="px-3 py-3 text-right font-semibold text-green-400">
                                                {player.points ??
                                                    player.totalPoints ??
                                                    0}
                                            </td>
                                        </tr>
                                    );
                                })}
                            </tbody>
                        </table>
                    </div>

                    {error && (
                        <p className="mt-3 text-xs text-yellow-400">
                            Could not refresh leaderboard. Showing last
                            available results.
                        </p>
                    )}
                </>
            )}
        </div>
    );
}

export default Leaderboard;

