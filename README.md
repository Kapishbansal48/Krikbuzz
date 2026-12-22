# Krikbuzz Live 🏏

A real-time cricket match centre built with the MERN stack. Krikbuzz
Live combines live ball-by-ball updates, match chat, fan predictions,
leaderboards, and AI-powered cricket features in one application.

> **Live demo:** https://krikbuzz-nine.vercel.app\
> **Backend API:** https://krikbuzz-live-api-bd32.onrender.com\
> **GitHub:** https://github.com/Kapishbansal48/Krikbuzz

## Features

-   **Live match centre** --- follow score and ball-by-ball events.
-   **Real-time updates** --- WebSocket connection for live match
    events, with sequence-based replay support for missed updates.
-   **User authentication** --- sign up, log in, and access protected
    features using JWT authentication.
-   **Fan chat** --- send messages during a match and receive live chat
    updates.
-   **AI chat moderation** --- checks messages against chat guidelines
    before they are published; moderation fails closed if the moderation
    service is unavailable.
-   **AI commentary** --- generates commentary from match events.
-   **Ask the Match** --- ask questions about match context and receive
    AI-generated, match-grounded answers.
-   **Predictions and leaderboard** --- submit match predictions and
    earn points based on prediction accuracy.
-   **User profile** --- view profile information and accumulated
    points.

## Tech Stack

### Frontend

-   React
-   Vite
-   Tailwind CSS
-   JavaScript
-   WebSocket client

### Backend

-   Node.js
-   Express.js
-   MongoDB and Mongoose
-   JSON Web Tokens (JWT)
-   bcrypt
-   WebSocket (`ws`)

### AI

-   Google Gemini
-   Groq

### Deployment

-   Vercel (frontend)
-   Render (backend)
-   MongoDB Atlas (database)

## Architecture

``` text
Krikbuzz/
├── client/                 # React + Vite frontend
└── server/
    ├── aiProviders/        # Gemini and Groq provider integrations
    ├── config/             # Server configuration
    ├── controllers/        # API request handlers
    ├── middleware/         # Authentication and other middleware
    ├── models/             # Mongoose models
    ├── routes/             # Express routes
    ├── services/           # AI, match, prediction and moderation logic
    ├── simulator/          # Demo match simulator
    ├── utils/              # Shared utilities
    ├── websocket/          # WebSocket server and broadcasting
    ├── server.js           # Backend entry point
    └── package.json
```

## Getting Started

### Prerequisites

-   Node.js and npm
-   MongoDB database (local MongoDB or MongoDB Atlas)
-   Gemini API key
-   Groq API key if you want to enable the Groq provider/fallback

### 1. Clone the repository

``` bash
git clone https://github.com/Kapishbansal48/Krikbuzz.git
cd Krikbuzz
```

### 2. Configure the backend

``` bash
cd server
npm install
```

Create a `.env` file inside `server/`:

``` env
PORT=5000
MONGODB_URI=your_mongodb_connection_string
JWT_SECRET=replace_with_a_long_random_secret

CLIENT_URL=http://localhost:5173

GEMINI_API_KEY=your_gemini_api_key
GROQ_API_KEY=your_groq_api_key
AI_PROVIDER=gemini
AI_FALLBACK_ENABLED=true
```

Use the exact environment-variable names expected by your current server
configuration. Keep real credentials private and never commit `.env`.

Start the backend using the script configured in `server/package.json`
(commonly):

``` bash
npm start
```

The backend should be available at `http://localhost:5000` if
`PORT=5000`.

### 3. Configure the frontend

Open a second terminal:

``` bash
cd client
npm install
```

Create `client/.env`:

``` env
VITE_API_BASE_URL=http://localhost:5000/api
VITE_WS_BASE_URL=ws://localhost:5000/ws
```

Start the Vite development server:

``` bash
npm run dev
```

Open the local URL printed by Vite (usually `http://localhost:5173`).

## Environment Variables

### Backend

  -----------------------------------------------------------------------
  Variable                            Purpose
  ----------------------------------- -----------------------------------
  `PORT`                              Port used by the Express server

  `MONGODB_URI`                       MongoDB connection string

  `JWT_SECRET`                        Secret used to sign and verify JWTs

  `CLIENT_URL`                        Allowed frontend origin(s) for CORS
                                      and WebSocket origin checks

  `GEMINI_API_KEY`                    Gemini API credential

  `GROQ_API_KEY`                      Groq API credential

  `AI_PROVIDER`                       Primary AI provider, for example
                                      `gemini`

  `AI_FALLBACK_ENABLED`               Enables the configured provider
                                      fallback when set to `true`
  -----------------------------------------------------------------------

If multiple frontend origins are supported, configure `CLIENT_URL` in
the comma-separated format implemented by the backend.

### Frontend

  Variable              Purpose
  --------------------- ----------------------------------------
  `VITE_API_BASE_URL`   Backend API base URL, including `/api`
  `VITE_WS_BASE_URL`    Backend WebSocket URL, including `/ws`

For production, set the frontend variables in Vercel and backend
variables in Render. Redeploy the frontend after changing Vite
environment variables.

## Deployment

### Frontend --- Vercel

1.  Import the GitHub repository into Vercel.
2.  Set the project root directory to `client`.
3.  Use the Vite build command: `npm run build`.
4.  Set the output directory to `dist`.
5.  Configure `VITE_API_BASE_URL` and `VITE_WS_BASE_URL` with the
    deployed backend URLs.
6.  Deploy.

### Backend --- Render

1.  Create a Web Service connected to the GitHub repository.
2.  Set the root directory to `server`.
3.  Set the build command to `npm install`.
4.  Set the start command to the start script configured in
    `server/package.json` (for example, `npm start`).
5.  Add the backend environment variables in Render.
6.  Set `CLIENT_URL` to the exact deployed frontend origin.
7.  Deploy and check the service logs.

Ensure MongoDB Atlas network access allows the deployed backend to
connect. Prefer a restricted network policy where possible rather than
leaving unrestricted access enabled.

## Important Notes

-   Do not commit `.env`, API keys, database credentials, or JWT
    secrets.
-   Configure CORS and WebSocket origin allowlists for the actual
    frontend domain.
-   AI responses depend on the availability and limits of the configured
    AI providers.
-   The included match simulator is intended for demonstration and
    development; it is not a live official cricket data feed.
-   Never rely on AI moderation as the only layer of community safety.
    Keep rate limits, validation, and server-side authorization enabled.

## Future Improvements

-   Integrate a licensed/live cricket data provider.
-   Add automated backend and frontend tests.
-   Improve observability, structured logging, and error reporting.
-   Add richer match statistics and player analytics.
-   Add CI checks and deployment workflows.

## Author

**Kapish Bansal**

Full-Stack Developer

------------------------------------------------------------------------

If you find a bug or have a suggestion, open an issue in the GitHub
repository.
