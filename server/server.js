require('dotenv').config();
// console.log(
//     'Mongo URI loaded:',
//     Boolean(process.env.MONGO_URI)
// );
const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const connectDB = require('./config/db');
const { startSimulator } = require('./simulator/ballSimulator');
const commentaryRoutes = require('./routes/commentaryRoutes');
const authRoutes = require('./routes/authRoutes');
const matchRoutes = require('./routes/matchRoutes');
const predictionRoutes = require('./routes/predictionRoutes');
const chatRoutes = require('./routes/chatRoutes');
const askRoutes = require('./routes/askRoutes');
const app = express();

const { initializeWebSocket } = require('./websocket/socketServer');

app.use(helmet());


const allowedOrigins = (
    process.env.CLIENT_URL || 'http://localhost:5173'
)
    .split(',')
    .map(origin => origin.trim().replace(/\/+$/, ''));

app.use(cors({
    origin: (origin, callback) => {
        if (!origin || allowedOrigins.includes(origin)) {
            return callback(null, true);
        }

        console.error('Blocked CORS origin:', origin);
        return callback(new Error('Not allowed by CORS'));
    },
    methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'Authorization']
}));


app.use(express.json({ limit: '10kb' }));
// app.use(express.json());

// Health check
app.get('/api/health', (req, res) => {
    res.status(200).json({
        status: 'ok'
    });
});

// Routes
app.use('/api/auth', authRoutes);
app.use('/api/matches', matchRoutes);
// app.use('/api/matches/:id/predictions', predictionRoutes);
app.use('/api/matches/:id', predictionRoutes);
app.use('/api/matches/:id/chat', chatRoutes);
app.use('/api/matches/:id/commentary', commentaryRoutes);
app.use('/api/matches/:id/ask', askRoutes);

// Start server after MongoDB connects

// Start server after MongoDB connects
const PORT = process.env.PORT || 5000;

const startServer = async () => {
    try {
        await connectDB();

        const server = app.listen(PORT, () => {
            console.log(`Server running on port ${PORT}`);
        });

        // Initialize WebSocket server
        initializeWebSocket(server);

        // Start demo simulator
        startSimulator('demo');

        return server;

    } catch (error) {
        console.error('Server startup failed:', error.message);
        process.exit(1);
    }
};

// Start only when this file is executed directly
if (require.main === module) {
    startServer();
}

// Export app for automated testing
module.exports = { app, startServer };

