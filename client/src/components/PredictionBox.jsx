import { useState } from 'react';
import { useAuth } from '../context/useAuth';
import { submitPrediction } from '../services/api';

function PredictionBox({ matchId, innings = 1, over = 0 }) {
    const { token, isAuthenticated } = useAuth();

    const [bucket, setBucket] = useState('');
    const [loading, setLoading] = useState(false);
    const [message, setMessage] = useState('');
    const [isError, setIsError] = useState(false);

    const handleSubmit = async () => {
        if (loading) return;
        if (!bucket) {
            setMessage('Please select a prediction.');
            setIsError(true);
            return;
        }

        try {
            setLoading(true);
            setMessage('');
            setIsError(false);

            // const data = await submitPrediction(
            await submitPrediction(
                matchId,
                { innings, over, bucket },
                token
            );

            setMessage(
                `Prediction submitted successfully for Over ${over + 1}: ${bucket} runs.`
            );
            setBucket('');
        }  catch (error) {
            const errorMessage = error.message || 'Failed to submit prediction.';

            if (errorMessage.toLowerCase().includes('already predicted')) {
                setMessage('You have already predicted for this over.');
            } else if (errorMessage.toLowerCase().includes('only allowed')) {
                setMessage('This over is locked. Please predict for the next available over.');
            } else {
                setMessage(errorMessage);
            }

            setIsError(true);

        } finally {
            setLoading(false);
        }
    };

    return (
        <section className="rounded-xl border border-slate-800 bg-slate-900 p-5">
            <h2 className="mb-2 text-xl font-bold text-white">
                Predict the Over
            </h2>

            <p className="mb-4 text-sm text-slate-400">
                Predict total runs in Over {over + 1}.
            </p>

            {!isAuthenticated ? (
                <p className="text-slate-400">
                    Please log in to submit predictions.
                </p>
            ) : (
                <>
                    <div
                        className="grid grid-cols-3 gap-3"
                        role="group"
                        aria-label={`Predict runs for over ${over + 1}`}
                    >
                        {['0-5', '6-10', '11+'].map((option) => (
                            <button
                                key={option}
                                type="button"
                                disabled={loading}
                                onClick={() => {
                                    setBucket(option);
                                    setMessage('');
                                    setIsError(false);
                                }}
                                className={`rounded-lg border p-4 font-bold transition disabled:cursor-not-allowed disabled:opacity-50 ${
                                    bucket === option
                                        ? 'border-green-400 bg-green-500 text-slate-950 ring-2 ring-green-400/30'
                                        : 'border-slate-700 bg-slate-800 text-white hover:border-green-400'
                                }`}
                            >
                                {option}
                            </button>
                        ))}
                    </div>

                    <button
                        type="button"
                        onClick={handleSubmit}
                        disabled={!bucket || loading}
                        className="mt-4 w-full rounded-lg bg-green-500 px-4 py-3 font-bold text-slate-950 transition hover:bg-green-400 disabled:cursor-not-allowed disabled:opacity-50"
                    >
                        {loading ? 'Submitting...' : 'Submit Prediction'}
                    </button>
                </>
            )}

            {message && (
                <p
                    role="status"
                    aria-live="polite"
                    className={`mt-3 text-sm ${
                        isError ? 'text-red-400' : 'text-green-400'
                    }`}
                >
                    {message}
                </p>
            )}
        </section>
    );
}

export default PredictionBox;

