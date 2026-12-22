// import { useLiveMatch } from '../hooks/useLiveMatch';
import { useEffect, useRef, useState } from 'react';
import { useAuth } from '../context/AuthContext';
import {
    getChatMessages,
    sendChatMessage
} from '../services/api';

function ChatBox({ matchId }) {
    const { token, isAuthenticated } = useAuth();

    const messagesEndRef = useRef(null);

    const [messages, setMessages] = useState([]);
    const [text, setText] = useState('');
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState('');

    // WebSocket connection
    // const handleNewBall = () => {};

    // const connectionStatus = useLiveMatch(
    //     matchId,
    //     0,
    //     handleNewBall
    // );

    // Fetch chat history
    useEffect(() => {
        const fetchMessages = async () => {
            try {
                const data = await getChatMessages(matchId);
                setMessages(data.chats || []);
            } catch (error) {
                setError(error.message);
            } finally {
                setLoading(false);
            }
        };

        if (matchId) fetchMessages();
    }, [matchId]);

    // Listen for real-time chat messages
    useEffect(() => {
        const handleChatMessage = (event) => {
            const newMessage = event.detail;

            setMessages((current) => {
                if (current.some(
                    (message) => message._id === newMessage._id
                )) {
                    return current;
                }

                return [...current, newMessage];
            });
        };

        window.addEventListener('krikbuzz-chat', handleChatMessage);

        return () => {
            window.removeEventListener('krikbuzz-chat', handleChatMessage);
        };
    }, []);

    // Auto-scroll to latest message
    useEffect(() => {
        messagesEndRef.current?.scrollIntoView({
            behavior: 'smooth'
        });
    }, [messages]);

    // Send message
    const handleSubmit = async (event) => {
        event.preventDefault();

        if (!text.trim()) return;

        try {
            setError('');

            const data = await sendChatMessage(
                matchId,
                text.trim(),
                token
            );

            setMessages((current) => {
                if (current.some(
                    (message) => message._id === data.chat._id
                )) {
                    return current;
                }

                return [...current, data.chat];
            });

            setText('');
        } catch (error) {
            setError(error.message);
        }
    };

    // Conditional return AFTER ALL hooks
    if (loading) {
        return <p className="text-slate-400">Loading chat...</p>;
    }

    return (
        <section className="rounded-xl border border-slate-800 bg-slate-900 p-5">
            {/* <p className="mb-3 text-xs text-slate-400">
                {connectionStatus === 'connected'
                    ? '🟢 Connected'
                    : '🟡 Connecting...'}
            </p> */}

            <h2 className="mb-4 text-xl font-bold text-white">
                Fan Chat
            </h2>

            <div className="mb-4 h-72 space-y-3 overflow-y-auto">
                {messages.length === 0 ? (
                    <p className="text-slate-400">
                        No messages yet. Start the conversation!
                    </p>
                ) : (
                    messages.map((message) => (
                        <div
                            key={message._id}
                            className="rounded-lg bg-slate-800 p-3"
                        >
                            <p className="text-sm font-semibold text-green-400">
                                {message.name}
                            </p>

                            <p className="mt-1 text-sm text-white">
                                {message.text}
                            </p>
                        </div>
                    ))
                )}

                <div ref={messagesEndRef} />
            </div>

            {error && (
                <p role="alert" className="mb-3 text-sm text-red-400">
                    {error}
                </p>
            )}

            {isAuthenticated ? (
                <form onSubmit={handleSubmit} className="flex gap-2">
                    <input
                        type="text"
                        value={text}
                        onChange={(event) => setText(event.target.value)}
                        placeholder="Share your thoughts..."
                        maxLength={500}
                        className="min-w-0 flex-1 rounded-lg border border-slate-700 bg-slate-950 px-4 py-3 text-white outline-none focus:border-green-400"
                    />

                    <button
                        type="submit"
                        disabled={!text.trim()}
                        className="rounded-lg bg-green-500 px-5 py-3 font-semibold text-slate-950 disabled:opacity-50"
                    >
                        Send
                    </button>
                </form>
            ) : (
                <p className="text-sm text-slate-400">
                    Please log in to participate in the chat.
                </p>
            )}
        </section>
    );
}

export default ChatBox;
