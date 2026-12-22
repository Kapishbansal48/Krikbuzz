import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

function Navbar() {
    const { user, isAuthenticated, logout } = useAuth();
    const navigate = useNavigate();

    const handleLogout = () => {
        const confirmed = window.confirm(
            'Are you sure you want to logout?'
        );

        if (confirmed) {
            logout();
            navigate('/login');
        }
    };

    return (
        <nav className="border-b border-slate-800 bg-slate-950">
            <div className="mx-auto flex max-w-7xl items-center justify-between px-6 py-4">

                {/* Logo */}
                <Link to="/" className="flex items-center gap-2">
                    <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-green-500 font-bold text-slate-950">
                        K
                    </div>

                    <h1 className="text-xl font-bold text-white">
                        Krikbuzz <span className="text-green-400">Live</span>
                    </h1>
                </Link>

                {/* Navigation Links */}
                <div className="hidden items-center gap-8 text-sm font-medium text-slate-300 md:flex">
                    <Link
                        to="/"
                        className="transition hover:text-green-400"
                    >
                        Home
                    </Link>

                    <Link
                        to="/#matches"
                        className="transition hover:text-green-400"
                    >
                        Matches
                    </Link>

                    <Link
                        to="/matches/demo/leaderboard"
                        className="transition hover:text-green-400"
                    >
                        Leaderboard
                    </Link>

                    <Link
                        to="/matches/demo#chat"
                        className="transition hover:text-green-400"
                    >
                        Fan Zone
                    </Link>

                    {isAuthenticated && (
                        <Link
                            to="/profile"
                            className="transition hover:text-green-400"
                        >
                            Profile
                        </Link>
                    )}
                </div>

                {/* Authentication Actions */}
                <div className="flex items-center gap-3">
                    {isAuthenticated ? (
                        <div className="flex items-center gap-3">
                            <span className="text-sm text-slate-300">
                                Welcome, {user?.name}
                            </span>

                            <button
                                onClick={handleLogout}
                                className="rounded-lg bg-red-500 px-4 py-2 text-sm font-semibold text-white transition hover:bg-red-400"
                            >
                                Logout
                            </button>
                        </div>
                    ) : (
                        <div className="flex items-center gap-3">
                            <Link
                                to="/login"
                                className="rounded-lg border border-slate-700 px-4 py-2 text-sm text-white transition hover:bg-slate-800"
                            >
                                Login
                            </Link>

                            <Link
                                to="/signup"
                                className="rounded-lg bg-green-500 px-4 py-2 text-sm font-semibold text-slate-950 transition hover:bg-green-400"
                            >
                                Sign Up
                            </Link>
                        </div>
                    )}
                </div>

            </div>
        </nav>
    );
}

export default Navbar;
