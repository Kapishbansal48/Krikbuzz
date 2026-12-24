import { useEffect, useState } from 'react';
import { AuthContext } from './AuthContext.js';
import { getCurrentUser } from '../services/api';

export function AuthProvider({ children }) {
    const [token, setToken] = useState(
        () => localStorage.getItem('token')
    );

    const [user, setUser] = useState(null);
    const [isLoading, setIsLoading] = useState(true);

    useEffect(() => {
        let isMounted = true;

        const verifyUser = async () => {
            if (!token) {
                if (isMounted) {
                    setUser(null);
                    setIsLoading(false);
                }
                return;
            }

            try {
                const data = await getCurrentUser(token);

                if (isMounted) {
                    setUser(data.user);
                }
            } catch (error) {
                console.error(
                    'Authentication verification failed:',
                    error.message
                );

                localStorage.removeItem('token');
                localStorage.removeItem('user');

                if (isMounted) {
                    setToken(null);
                    setUser(null);
                }
            } finally {
                if (isMounted) {
                    setIsLoading(false);
                }
            }
        };

        verifyUser();

        return () => {
            isMounted = false;
        };
    }, [token]);

    const login = (authData) => {
        localStorage.setItem('token', authData.token);
        localStorage.setItem(
            'user',
            JSON.stringify(authData.user)
        );

        setToken(authData.token);
        setUser(authData.user);
    };

    const logout = () => {
        localStorage.removeItem('token');
        localStorage.removeItem('user');

        setToken(null);
        setUser(null);
    };

    const isAuthenticated = Boolean(token && user);

    const value = {
        token,
        user,
        isAuthenticated,
        isLoading,
        login,
        logout
    };

    return (
        <AuthContext.Provider value={value}>
            {children}
        </AuthContext.Provider>
    );
}
