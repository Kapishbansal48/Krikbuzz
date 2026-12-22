// import { useEffect, useState } from 'react';

import Navbar from '../components/Navbar';
import MatchCard from '../components/MatchCard';
import Scoreboard from '../components/Scoreboard';

// import { getMatches } from '../services/api';

import { useEffect, useState, useCallback } from 'react';
import { useLiveMatch } from '../hooks/useLiveMatch';

import BallFeed from '../components/BallFeed';
import { getMatches, getMatchBalls } from '../services/api';

function Home() {
    const [matches, setMatches] = useState([]);
    const [selectedMatch, setSelectedMatch] = useState(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState('');
    const handleNewBall = useCallback((ball) => {

            setBalls((currentBalls) => {
                const updatedBalls = [
                    ball,
                    ...currentBalls.filter((item) => item.seq !== ball.seq),
                ];

                return updatedBalls.slice(0, 30);
            });

            setSelectedMatch((currentMatch) => {
                if (!currentMatch) return currentMatch;

                return {
                    ...currentMatch,
                    runs: currentMatch.runs + ball.runs + ball.extras,
                    wickets: currentMatch.wickets + (ball.isWicket ? 1 : 0),
                    legalBalls: currentMatch.legalBalls + (ball.isLegal ? 1 : 0),
                    lastSeq: ball.seq,
                };
            });

            setMatches((currentMatches) =>
                currentMatches.map((match) => {
                    if (match.matchId !== ball.matchId) return match;

                    return {
                        ...match,
                        runs: match.runs + ball.runs + ball.extras,
                        wickets: match.wickets + (ball.isWicket ? 1 : 0),
                        legalBalls: match.legalBalls + (ball.isLegal ? 1 : 0),
                        lastSeq: ball.seq,
                    };
                })
            );
        }, []);

    const connectionStatus = useLiveMatch(
        selectedMatch?.matchId,
        selectedMatch?.lastSeq ?? 0,
        handleNewBall
    );

    const [balls, setBalls] = useState([]);

    useEffect(() => {
        const fetchMatches = async () => {
            try {
                const data = await getMatches();

                setMatches(data.matches || []);

                if (data.matches?.length > 0) {
                    setSelectedMatch(data.matches[0]);
                }

            } catch (err) {
                setError(err.message || 'Failed to load matches');
            } finally {
                setLoading(false);
            }
        };

        fetchMatches();
    }, []);

    useEffect(() => {
        if (!selectedMatch?.matchId) return;

        const fetchBalls = async () => {
            try {
                const data = await getMatchBalls(selectedMatch.matchId, 0);

                setBalls((currentBalls) => {
                    const combined = [...currentBalls, ...(data.balls || [])];

                    const uniqueBalls = Array.from(
                        new Map(
                            combined.map((ball) => [ball.seq, ball])
                        ).values()
                    );

                    return uniqueBalls
                        .sort((a, b) => b.seq - a.seq)
                        .slice(0, 30);
                });
            } catch (error) {
                console.error('Failed to fetch ball history:', error);
            }
        };

        fetchBalls();
    }, [selectedMatch?.matchId]);

    return (
        <div className="min-h-screen bg-slate-950 text-white">

            <Navbar />

            <div className="mx-auto max-w-7xl px-6 pt-4">
                <div className="flex items-center gap-2 text-sm">
                    <span
                        className={`h-2.5 w-2.5 rounded-full ${
                            connectionStatus === 'connected'
                                ? 'bg-green-500'
                                : connectionStatus === 'connecting'
                                ? 'bg-yellow-400'
                                : 'bg-red-500'
                        }`}
                    />

                    <span className="text-slate-400">
                        {connectionStatus === 'connected'
                            ? 'Live connection active'
                            : connectionStatus === 'connecting'
                            ? 'Connecting to live match...'
                            : connectionStatus === 'error'
                            ? 'Connection error'
                            : 'Reconnecting...'}
                    </span>
                </div>
            </div>

            <main className="mx-auto max-w-7xl px-6 py-10">

                {/* Hero Section */}
                <section className="mb-10">
                    <p className="font-semibold uppercase tracking-widest text-green-400">
                        Welcome to Krikbuzz Live
                    </p>

                    <h1 className="mt-3 text-4xl font-extrabold md:text-5xl">
                        Every Ball.
                        <span className="text-green-400"> Every Moment.</span>
                    </h1>

                    <p className="mt-4 max-w-xl text-slate-400">
                        Follow live cricket scores, ball-by-ball updates
                        and match action in real time.
                    </p>
                </section>

                {/* Loading */}
                {loading && (
                    <p className="py-10 text-center text-slate-400">
                        Loading matches...
                    </p>
                )}

                {/* Error */}
                {!loading && error && (
                    <p className="rounded-xl bg-red-500/10 p-4 text-red-400">
                        {error}
                    </p>
                )}

                {!loading && !error && (
                    <>
                        {/* Live Scoreboard */}
                        {selectedMatch && (
                            <section className="mb-12">
                                <h2 className="mb-5 text-2xl font-bold">
                                    Live Scoreboard
                                </h2>

                                <Scoreboard match={selectedMatch} />
                                <BallFeed balls={balls} />
                            </section>
                        )}

                        {/* Match List */}
                        <section id="matches">
                            <h2 className="mb-5 text-2xl font-bold">
                                All Matches
                            </h2>

                            {matches.length === 0 ? (
                                <p className="text-slate-400">
                                    No matches available right now.
                                </p>
                            ) : (
                                <div className="grid gap-5 md:grid-cols-2 lg:grid-cols-3">
                                    {matches.map((match) => (
                                        <button
                                            key={match._id}
                                            onClick={() => setSelectedMatch(match)}
                                            className="text-left"
                                        >
                                            <MatchCard match={match} />
                                        </button>
                                    ))}
                                </div>
                            )}
                        </section>
                    </>
                )}

            </main>
        </div>
    );
}

export default Home;
