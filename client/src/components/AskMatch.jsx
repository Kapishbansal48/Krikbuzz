import { useState } from 'react';
import { askMatchQuestion } from '../services/api';
import { useAuth } from '../context/AuthContext';

function AskMatch({ matchId }) {
    const [question, setQuestion] = useState('');
    const [messages, setMessages] = useState([]);
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState('');
    const { token, isAuthenticated } = useAuth();

    const handleSubmit = async (e) => {
        e.preventDefault();
        if (!isAuthenticated || !token) {
            setError('Please log in to use Ask the Match.');
            return;
        }

        const trimmedQuestion = question.trim();

        if (!trimmedQuestion || loading) return;

        setMessages(prev => [
            ...prev,
            {
                role: 'user',
                text: trimmedQuestion
            }
        ]);

        setQuestion('');
        setLoading(true);
        setError('');

        try {
            const data = await askMatchQuestion(
                matchId,
                trimmedQuestion,
                token
            );

            setMessages(prev => [
                ...prev,
                {
                    role: 'assistant',
                    text: data.answer
                }
            ]);
        } catch (err) {
            setError(err.message || 'Unable to get an answer.');
        } finally {
            setLoading(false);
        }
    };

    return (
        <section className="rounded-xl border border-slate-800 bg-slate-900 p-5">

            <div className="mb-5">
                <h2 className="text-xl font-bold text-white">
                    🤖 Ask the Match
                </h2>

                <p className="mt-1 text-sm text-slate-400">
                    Ask questions about the ongoing cricket match.
                </p>
            </div>

            <div className="mb-5 max-h-96 space-y-4 overflow-y-auto">

                {messages.length === 0 && (
                    <div className="rounded-lg bg-slate-800 p-4 text-sm text-slate-400">
                        Try asking:
                        <ul className="mt-2 list-disc space-y-1 pl-5">
                            <li>How many runs have been scored?</li>
                            <li>What happened in recent deliveries?</li>
                            <li>Who took the latest wicket?</li>
                        </ul>
                    </div>
                )}

                {messages.map((message, index) => (
                    <div
                        key={index}
                        className={`max-w-[85%] rounded-xl p-3 text-sm ${
                            message.role === 'user'
                                ? 'ml-auto bg-blue-600 text-white'
                                : 'bg-slate-800 text-slate-200'
                        }`}
                    >
                        <p className="mb-1 text-xs font-semibold opacity-70">
                            {message.role === 'user' ? 'You' : 'AI Assistant'}
                        </p>

                        <p className="whitespace-pre-wrap">
                            {message.text}
                        </p>
                    </div>
                ))}

                {loading && (
                    <div className="rounded-lg bg-slate-800 p-3 text-sm text-purple-300">
                        AI is thinking...
                    </div>
                )}

            </div>

            {error && (
                <p role="alert" className="mb-3 text-sm text-red-400">
                    {error}
                </p>
            )}

            <form onSubmit={handleSubmit} className="flex gap-2">

                <input
                    type="text"
                    value={question}
                    onChange={(e) => setQuestion(e.target.value)}
                    placeholder="Ask anything about this match..."
                    maxLength={500}
                    disabled={loading}
                    className="min-w-0 flex-1 rounded-lg border border-slate-700 bg-slate-800 px-4 py-3 text-sm text-white outline-none focus:border-purple-500"
                />

                <button
                    type="submit"
                    disabled={loading || !question.trim()}
                    className="rounded-lg bg-purple-600 px-4 py-3 text-white hover:bg-purple-500 disabled:cursor-not-allowed disabled:opacity-50"
                    aria-label="Send question"
                >
                    <span aria-hidden="true">➤</span>
                </button>

            </form>

        </section>
    );
}

export default AskMatch;