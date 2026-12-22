import ChatBox from '../components/ChatBox';
import { useEffect, useState } from 'react';
import { useParams } from 'react-router-dom';
import { useCallback } from 'react';
import { useLiveMatch } from '../hooks/useLiveMatch';
import Navbar from '../components/Navbar';
import Scoreboard from '../components/Scoreboard';
import BallFeed from '../components/BallFeed';
import PredictionBox from '../components/PredictionBox';
import Leaderboard from '../components/Leaderboard';
import { Link } from 'react-router-dom';
import AICommentary from '../components/AICommentary';
import AskMatch from '../components/AskMatch';

import {
    getMatchById,
    getMatchBalls
} from '../services/api';

function MatchDetails() {
    const { matchId } = useParams();

    const [match, setMatch] = useState(null);
    const [balls, setBalls] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState('');
    const handleNewBall = useCallback((ball) => {
        setBalls((currentBalls) => {
            if (currentBalls.some((item) => item.seq === ball.seq)) {
                return currentBalls;
            }

            return [...currentBalls, ball]
                .sort((a, b) => b.seq - a.seq)
                .slice(0, 30);
        });

        setMatch((currentMatch) => {
            if (!currentMatch || ball.seq <= currentMatch.lastSeq) {
                return currentMatch;
            }

            return {
                ...currentMatch,
                runs: currentMatch.runs + ball.runs + ball.extras,
                wickets: currentMatch.wickets + (ball.isWicket ? 1 : 0),
                legalBalls: currentMatch.legalBalls + (ball.isLegal ? 1 : 0),
                lastSeq: ball.seq
            };
        });
    }, []);
    const handleNewChat = useCallback((newMessage) => {
        window.dispatchEvent(
            new CustomEvent('krikbuzz-chat', {
                detail: newMessage
            })
        );
    }, []);
    const connectionStatus = useLiveMatch(
        match?.matchId,
        match?.lastSeq ?? 0,
        handleNewBall,
        handleNewChat
    );
    useEffect(() => {
        const fetchMatchDetails = async () => {
            try {
                setLoading(true);
                setError('');

                const matchData = await getMatchById(matchId);
                const ballsData = await getMatchBalls(matchId, 0);

                setMatch(matchData.match);
                setBalls(ballsData.balls || []);

            } catch (err) {
                setError(err.message || 'Failed to load match details');
            } finally {
                setLoading(false);
            }
        };

        fetchMatchDetails();
    }, [matchId]);

    const currentOver = Math.floor((match?.legalBalls || 0) / 6);

    const currentOverStarted = balls.some(
        (ball) =>
            ball.innings === match?.currentInnings &&
            ball.over === currentOver
    );

    const upcomingOver = currentOverStarted
        ? currentOver + 1
        : currentOver;

    return (
        <div className="min-h-screen bg-slate-950 text-white">
            <Navbar />

            <main className="mx-auto max-w-7xl px-6 py-10">

                <h1 className="mb-8 text-3xl font-bold">
                    Match Details
                </h1>
                <div className="mb-6 flex items-center gap-2 text-sm">
                    <span
                        className={`h-2 w-2 rounded-full ${
                            connectionStatus === 'connected'
                                ? 'bg-green-400'
                                : connectionStatus === 'connecting'
                                ? 'bg-yellow-400'
                                : 'bg-red-400'
                        }`}
                    />

                    <span className="text-slate-400">
                        {connectionStatus === 'connected'
                            ? 'Live connection active'
                            : connectionStatus === 'connecting'
                            ? 'Connecting to live match...'
                            : 'Reconnecting...'}
                    </span>
                </div>

                {loading && (
                    <p className="text-slate-400">
                        Loading match...
                    </p>
                )}

                {error && (
                    <p className="rounded-lg bg-red-500/10 p-4 text-red-400">
                        {error}
                    </p>
                )}

                {!loading && match && (
                    <div className="space-y-8">
                        <Scoreboard match={match} />

                        <PredictionBox
                            matchId={matchId}
                            innings={match.currentInnings}
                            over={upcomingOver}
                        />

                        <div className="flex justify-end">
                            <Link
                                to={`/matches/${matchId}/leaderboard`}
                                className="text-sm font-semibold text-blue-400 hover:text-blue-300"
                            >
                                View Full Leaderboard →
                            </Link>
                        </div>

                        <Leaderboard matchId={matchId} />

                        <BallFeed balls={balls} />

                        <AICommentary matchId={matchId} />

                        <AskMatch matchId={matchId} />

                        <ChatBox matchId={matchId} />
                    </div>
                )}

            </main>
        </div>
    );
}

export default MatchDetails;
