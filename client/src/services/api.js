const API_BASE_URL = (
    import.meta.env.VITE_API_BASE_URL ||
    'http://localhost:5000/api'
).replace(/\/+$/, '');

// Generic API request function
const apiRequest = async (endpoint, options = {}) => {
    try {
        const response = await fetch(`${API_BASE_URL}${endpoint}`, {
            ...options,
            headers: {
                'Content-Type': 'application/json',
                ...options.headers,
            },
        });

        const data = await response.json();

        if (!response.ok) {
            throw new Error(data.message || 'Something went wrong');
        }

        return data;

    } catch (error) {
        console.error('API Error:', error.message);
        throw error;
    }
};

// Fetch all matches
export const getMatches = () => {
    return apiRequest('/matches');
};

// Fetch a single match
export const getMatchById = (matchId) => {
    return apiRequest(`/matches/${matchId}`);
};

// Fetch ball-by-ball commentary
export const getMatchBalls = (matchId, since = 0) => {
    return apiRequest(`/matches/${matchId}/balls?since=${since}`);
};

// Health check
export const checkBackendHealth = () => {
    return apiRequest('/health');
};

// Authentication APIs
export const signupUser = (userData) =>
    apiRequest('/auth/signup', {
        method: 'POST',
        body: JSON.stringify(userData),
    });

export const loginUser = (userData) =>
    apiRequest('/auth/login', {
        method: 'POST',
        body: JSON.stringify(userData),
    });

export const getCurrentUser = (token) =>
    apiRequest('/auth/me', {
        headers: {
            Authorization: `Bearer ${token}`,
        },
    });

    // Chat APIs

export const getChatMessages = (matchId) =>
    apiRequest(`/matches/${matchId}/chat`);

export const sendChatMessage = (matchId, text, token) =>
    apiRequest(`/matches/${matchId}/chat`, {
        method: 'POST',
        headers: {
            Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ text }),
    });

    // Prediction APIs
export const submitPrediction = (matchId, prediction, token) =>
    apiRequest(`/matches/${matchId}/predictions`, {
        method: 'POST',
        headers: {
            Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify(prediction),
    });

export const getLeaderboard = (matchId) =>
    apiRequest(`/matches/${matchId}/leaderboard`);

export const getCommentaries = (matchId) =>
    apiRequest(`/matches/${matchId}/commentary`);

// Ask the Match API
export const askMatchQuestion = (matchId, question, token) =>
    apiRequest(`/matches/${matchId}/ask`, {
        method: 'POST',
        headers: {
            Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ question }),
    });