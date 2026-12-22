const WebSocket = require('ws');
const Ball = require('../models/Ball');
const Match = require('../models/Match');

let wss;
const MAX_CONNECTIONS_PER_MATCH = 500;
const allowedOrigins = (
    process.env.CLIENT_URL || 'http://localhost:5173'
)
    .split(',')
    .map(origin => origin.trim());
const initializeWebSocket = (server) => {
    wss = new WebSocket.Server({
        noServer: true,
        maxPayload: 64 * 1024
    });

    // Heartbeat: detect disconnected clients
const heartbeatInterval = setInterval(() => {
    wss.clients.forEach((client) => {
        if (client.isAlive === false) {
            console.log('Terminating inactive WebSocket client');
            return client.terminate();
        }

        client.isAlive = false;
        client.ping();
    });
}, 30000);

heartbeatInterval.unref();

server.on('close', () => {
    clearInterval(heartbeatInterval);
});

    server.on('upgrade', async (request, socket, head) => {

        // Validate browser origin
        const origin = request.headers.origin;

        if (origin && !allowedOrigins.includes(origin)) {
            console.log('WebSocket rejected: Unauthorized origin:', origin);
            socket.destroy();
            return;
        }

        const url = new URL(
            request.url,
            'http://localhost'
        );

        if (url.pathname !== '/ws') {
            socket.destroy();
            return;
        }

        const matchId = url.searchParams.get('matchId');
        const since = Number(url.searchParams.get('since') || 0);

        if (
            !matchId ||
            !Number.isSafeInteger(since) ||
            since < 0
        ) {
            socket.destroy();
            return;
        }

        // Verify that the match exists
        let matchExists;

        try {
            matchExists = await Match.exists({ matchId });
        } catch (error) {
            console.error('WebSocket match validation error:', error.message);
            socket.destroy();
            return;
        }

        if (!matchExists) {
            console.log(`WebSocket rejected: Match not found: ${matchId}`);
            socket.destroy();
            return;
        }

        const matchConnections = Array.from(wss.clients).filter(
            client =>
                client.matchId === matchId &&
                client.readyState === WebSocket.OPEN
        ).length;

        if (matchConnections >= MAX_CONNECTIONS_PER_MATCH) {
            console.log(`WebSocket rejected: Match ${matchId} is full`);

            socket.write(
                'HTTP/1.1 503 Service Unavailable\r\n\r\n'
            );

            socket.destroy();
            return;
        }

        wss.handleUpgrade(request, socket, head, (ws) => {
            ws.matchId = matchId;
            ws.lastSentSeq = since;
            ws.replaying = true;
            ws.pendingBalls = [];

            wss.emit('connection', ws);
        });
    });

    wss.on('connection', async (ws) => {
        ws.isAlive = true;

        ws.on('pong', () => {
            ws.isAlive = true;
        });

        console.log(`Fan connected to match: ${ws.matchId}`);

        try {
            // Load all missed balls from MongoDB
            const missedBalls = await Ball.find({
                matchId: ws.matchId,
                seq: { $gt: ws.lastSentSeq }
            })
                .sort({ seq: 1 })
                .lean();

            // Send missed balls in sequence order
            for (const ball of missedBalls) {
                if (ws.readyState !== WebSocket.OPEN) return;

                if (ball.seq <= ws.lastSentSeq) continue;

                ws.send(JSON.stringify({
                    type: 'ball',
                    seq: ball.seq,
                    ball
                }));

                ws.lastSentSeq = ball.seq;
            }

            // Send any new balls that arrived during replay
            ws.pendingBalls.sort((a, b) => a.seq - b.seq);

            for (const ball of ws.pendingBalls) {
                if (ws.readyState !== WebSocket.OPEN) return;

                if (ball.seq <= ws.lastSentSeq) continue;

                ws.send(JSON.stringify({
                    type: 'ball',
                    seq: ball.seq,
                    ball
                }));

                ws.lastSentSeq = ball.seq;
            }

            ws.pendingBalls = [];
            ws.replaying = false;

            ws.send(JSON.stringify({
                type: 'connected',
                matchId: ws.matchId,
                lastSeq: ws.lastSentSeq
            }));

        } catch (error) {
            console.error('WebSocket replay error:', error.message);
            ws.close(1011, 'Unable to load missed balls');
        }

        ws.on('close', () => {
            console.log(`Fan disconnected from match: ${ws.matchId}`);
        });
    });

    console.log('WebSocket server initialized');
};

// Broadcast a new ball
const broadcastBall = (matchId, ball) => {
    if (!wss) return;

    wss.clients.forEach((client) => {
        if (
            client.readyState !== WebSocket.OPEN ||
            client.matchId !== matchId
        ) {
            return;
        }

        if (client.replaying) {
            client.pendingBalls.push(ball);
            return;
        }

        if (ball.seq <= client.lastSentSeq) return;

        client.send(JSON.stringify({
            type: 'ball',
            seq: ball.seq,
            ball
        }));

        client.lastSentSeq = ball.seq;
    });
};

const broadcastChat = (matchId, chat) => {
    if (!wss) return;

    wss.clients.forEach((client) => {
        if (
            client.readyState !== WebSocket.OPEN ||
            client.matchId !== matchId
        ) {
            return;
        }

        client.send(JSON.stringify({
            type: 'chat',
            chat
        }));
    });
};

module.exports = {
    initializeWebSocket,
    broadcastBall,
    broadcastChat
};
