import { BrowserRouter, Routes, Route } from 'react-router-dom';
import MatchDetails from './pages/MatchDetails';
import { AuthProvider } from './context/AuthContext.jsx';
import NotFound from './pages/NotFound';
import Home from './pages/Home';
import Login from './pages/Login';
import Signup from './pages/Signup';
import Profile from './pages/Profile';
import LeaderboardPage from './pages/LeaderboardPage';

import ProtectedRoute from './components/ProtectedRoute';

function App() {
    return (
        <AuthProvider>
            <BrowserRouter>
                <Routes>
                    {/* Public routes */}
                    <Route path="/" element={<Home />} />
                    <Route path="/matches/:matchId" element={<MatchDetails />} />
                    <Route path="/login" element={<Login />} />
                    <Route path="/signup" element={<Signup />} />
                    <Route
                        path="/matches/:matchId/leaderboard"
                        element={<LeaderboardPage />}
                    />
                    {/* Protected routes */}
                    <Route
                        path="/profile"
                        element={
                            <ProtectedRoute>
                                <Profile />
                            </ProtectedRoute>
                        }
                    />
                    <Route path="*" element={<NotFound />} />
                </Routes>
            </BrowserRouter>
        </AuthProvider>
    );
}

export default App;
