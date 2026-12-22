import { Link } from 'react-router-dom';

function NotFound() {
    return (
        <div className="flex min-h-screen flex-col items-center justify-center bg-slate-950 px-6 text-center text-white">

            <h1 className="text-8xl font-extrabold text-green-400">
                404
            </h1>

            <h2 className="mt-4 text-2xl font-bold">
                Page Not Found
            </h2>

            <p className="mt-3 max-w-md text-slate-400">
                Looks like you've hit a boundary!
                The page you're looking for doesn't exist.
            </p>

            <Link
                to="/"
                className="mt-8 rounded-lg bg-green-500 px-6 py-3 font-semibold text-slate-950 transition hover:bg-green-400"
            >
                Back to Home
            </Link>

        </div>
    );
}

export default NotFound;
