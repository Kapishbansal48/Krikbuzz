import { useEffect, useState } from 'react';
import { getCommentaries } from '../services/api';

function AICommentary({ matchId }) {
    const [commentaries, setCommentaries] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState('');

    useEffect(() => {
        if (!matchId) return;

        let isMounted = true;

        const fetchCommentaries = async () => {
            try {
                const data = await getCommentaries(matchId);

                if (isMounted) {
                    setCommentaries(data.commentaries || []);
                    setError('');
                }
            } catch (err) {
                if (isMounted) {
                    setError(err.message);
                }
            } finally {
                if (isMounted) {
                    setLoading(false);
                }
            }
        };

        fetchCommentaries();

        // Refresh commentary every 5 seconds.
        const interval = setInterval(fetchCommentaries, 5000);

        return () => {
            isMounted = false;
            clearInterval(interval);
        };
    }, [matchId]);

    return (
        <section className="rounded-xl border border-slate-800 bg-slate-900 p-5">
            <div className="mb-5 flex items-center justify-between">
                <h2 className="text-xl font-bold text-white">
                    🤖 AI Match Commentary
                </h2>

                <span className="rounded-full bg-purple-500/10 px-3 py-1 text-xs text-purple-400">
                    AI Powered
                </span>
            </div>

            {loading && (
                <p className="text-slate-400">
                    Loading AI commentary...
                </p>
            )}

            {error && (
                <p role="alert" className="text-red-400">
                    {error}
                </p>
            )}

            {!loading && !error && commentaries.length === 0 && (
                <p className="text-slate-400">
                    Waiting for AI commentary...
                </p>
            )}

            <div className="space-y-3">
                {commentaries.map((item) => (
                    <div
                        key={`${item.innings}-${item.seq}`}
                        className="rounded-lg bg-slate-800 p-4"
                    >
                        <div className="mb-2 flex items-center justify-between">
                            <span className="text-xs font-semibold text-purple-400">
                                BALL #{item.seq}
                            </span>

                            <span className="text-xs text-slate-500">
                                {item.status}
                            </span>
                        </div>

                        <p className="text-sm leading-6 text-slate-200">
                            {item.text}
                        </p>
                    </div>
                ))}
            </div>
        </section>
    );
}

export default AICommentary;
