import Navbar from '../components/Navbar';
import { useAuth } from '../context/AuthContext';

function Profile() {
    const { user } = useAuth();

    return (
        <div className="min-h-screen bg-slate-950 text-white">
            <Navbar />

            <main className="mx-auto max-w-4xl px-6 py-12">
                <div className="rounded-2xl border border-slate-800 bg-slate-900 p-8">

                    <h1 className="text-3xl font-bold">
                        My Profile
                    </h1>

                    <p className="mt-2 text-slate-400">
                        Your Krikbuzz Live account information.
                    </p>

                    <div className="mt-8 space-y-5">

                        <div>
                            <p className="text-sm text-slate-400">Name</p>
                            <p className="mt-1 text-lg font-semibold">
                                {user?.name}
                            </p>
                        </div>

                        <div>
                            <p className="text-sm text-slate-400">Email</p>
                            <p className="mt-1 text-lg font-semibold">
                                {user?.email}
                            </p>
                        </div>

                        <div>
                            <p className="text-sm text-slate-400">Role</p>
                            <p className="mt-1 text-lg font-semibold capitalize">
                                {user?.role}
                            </p>
                        </div>

                        <div>
                            <p className="text-sm text-slate-400">Lifetime Points</p>

                            <p className="mt-1 text-3xl font-bold text-yellow-400">
                                {user?.points ?? 0}
                            </p>

                            <p className="mt-1 text-xs text-slate-500">
                                Total points earned across all matches.
                            </p>
                        </div>

                    </div>
                </div>
            </main>
        </div>
    );
}

export default Profile;
