import {
    createContext,
    useContext,
    useEffect,
    useState
} from 'react';

import { getCurrentUser } from '../services/api';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {

    const [token, setToken] = useState(
        () => localStorage.getItem('token')
    );

    const [user, setUser] = useState(null);

    const [isLoading, setIsLoading] = useState(true);

    // Verify saved token when application starts
    useEffect(() => {
        const verifyUser = async () => {

            if (!token) {
                setUser(null);
                setIsLoading(false);
                return;
            }

            try {
                const data = await getCurrentUser(token);
                setUser(data.user);
            } catch (error) {
                console.error('Authentication verification failed:', error.message);

                localStorage.removeItem('token');
                localStorage.removeItem('user');

                setToken(null);
                setUser(null);
            } finally {
                setIsLoading(false);
            }
        };

        verifyUser();
    }, [token]);

    // Login
    const login = (authData) => {
        localStorage.setItem('token', authData.token);
        localStorage.setItem('user', JSON.stringify(authData.user));

        setToken(authData.token);
        setUser(authData.user);
    };

    // Logout
    const logout = () => {
        localStorage.removeItem('token');
        localStorage.removeItem('user');

        setToken(null);
        setUser(null);
    };

    const isAuthenticated = Boolean(token && user);

    return (
        <AuthContext.Provider
            value={{
                token,
                user,
                isAuthenticated,
                isLoading,
                login,
                logout
            }}
        >
            {children}
        </AuthContext.Provider>
    );
}

export function useAuth() {
    const context = useContext(AuthContext);

    if (!context) {
        throw new Error('useAuth must be used inside AuthProvider');
    }

    return context;
}
