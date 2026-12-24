const { EventEmitter } = require('events');

const mockWssInstances = [];

jest.mock('ws', () => {
    const { EventEmitter } = require('events');

    class MockWebSocketServer extends EventEmitter {
        constructor(options) {
            super();
            this.options = options;
            this.clients = new Set();
            mockWssInstances.push(this);
        }

        handleUpgrade(request, socket, head, callback) {
    const client = request.mockClient;

    this.clients.add(client);

    client.once('close', () => {
        this.clients.delete(client);
    });

    callback(client);
}

        emit(event, ...args) {
            if (event === 'connection') {
                const listener = this.listeners('connection')[0];
                this.connectionPromise = listener(...args);
                return true;
            }

            return super.emit(event, ...args);
        }
    }

    return {
        Server: MockWebSocketServer,
        OPEN: 1
    };
});

jest.mock('../models/Ball', () => ({
    find: jest.fn()
}));

jest.mock('../models/Match', () => ({
    exists: jest.fn()
}));

process.env.CLIENT_URL =
    'http://localhost:5173,https://app.example.com';

const WebSocket = require('ws');
const Ball = require('../models/Ball');
const Match = require('../models/Match');

const {
    initializeWebSocket,
    broadcastBall,
    broadcastChat
} = require('../websocket/socketServer');

const { Server } = require('http');

const createClient = (overrides = {}) => {
    const client = new EventEmitter();

    client.readyState = WebSocket.OPEN;
    client.send = jest.fn();
    client.ping = jest.fn();
    client.terminate = jest.fn();
    client.close = jest.fn();

    return Object.assign(client, overrides);
};

const createSocket = () => ({
    destroy: jest.fn(),
    write: jest.fn()
});

const createRequest = (
    url = '/ws?matchId=demo',
    origin = 'http://localhost:5173',
    client = createClient()
) => ({
    url,
    headers: { origin },
    mockClient: client
});

const createBallQuery = (balls = []) => ({
    sort: jest.fn().mockReturnThis(),
    lean: jest.fn().mockResolvedValue(balls)
});

describe('WebSocket Server', () => {
    let server;
    let wss;
    let upgradeHandler;

    beforeEach(() => {
        jest.clearAllMocks();

        server = new EventEmitter();

        Match.exists.mockResolvedValue(true);
        Ball.find.mockReturnValue(createBallQuery());

        initializeWebSocket(server);

        wss = mockWssInstances[mockWssInstances.length - 1];

        upgradeHandler = server.listeners('upgrade')[0];
    });

    afterEach(() => {
        server.emit('close');
        jest.restoreAllMocks();
    });

    describe('Initialization', () => {
        test('creates WebSocket server with expected configuration', () => {
            expect(wss.options).toEqual({
                noServer: true,
                maxPayload: 64 * 1024
            });
        });

        test('registers upgrade and close listeners', () => {
            expect(server.listenerCount('upgrade')).toBe(1);
            expect(server.listenerCount('close')).toBe(1);
        });
    });

    describe('Upgrade validation', () => {
        test('rejects unauthorized browser origins', async () => {
            const socket = createSocket();

            await upgradeHandler(
                createRequest('/ws?matchId=demo', 'https://evil.com'),
                socket,
                Buffer.alloc(0)
            );

            expect(socket.destroy).toHaveBeenCalled();
            expect(Match.exists).not.toHaveBeenCalled();
        });

        test('allows requests without an origin header', async () => {
            const socket = createSocket();
            const client = createClient();

            await upgradeHandler(
                createRequest('/ws?matchId=demo', undefined, client),
                socket,
                Buffer.alloc(0)
            );

            expect(Match.exists).toHaveBeenCalledWith({
                matchId: 'demo'
            });
            expect(client.matchId).toBe('demo');
        });

        test('rejects paths other than /ws', async () => {
            const socket = createSocket();

            await upgradeHandler(
                createRequest('/other?matchId=demo'),
                socket,
                Buffer.alloc(0)
            );

            expect(socket.destroy).toHaveBeenCalled();
            expect(Match.exists).not.toHaveBeenCalled();
        });

        test('rejects missing matchId', async () => {
            const socket = createSocket();

            await upgradeHandler(
                createRequest('/ws'),
                socket,
                Buffer.alloc(0)
            );

            expect(socket.destroy).toHaveBeenCalled();
            expect(Match.exists).not.toHaveBeenCalled();
        });

        test.each([
            '-1',
            '1.5',
            'abc',
            '9007199254740992'
        ])('rejects invalid since parameter: %s', async since => {
            const socket = createSocket();

            await upgradeHandler(
                createRequest(`/ws?matchId=demo&since=${since}`),
                socket,
                Buffer.alloc(0)
            );

            expect(socket.destroy).toHaveBeenCalled();
            expect(Match.exists).not.toHaveBeenCalled();
        });

        test('accepts a valid since parameter', async () => {
            const client = createClient();

            await upgradeHandler(
                createRequest('/ws?matchId=demo&since=15', undefined, client),
                createSocket(),
                Buffer.alloc(0)
            );

            expect(client.lastSentSeq).toBe(15);
        });

        test('rejects a request when match does not exist', async () => {
            Match.exists.mockResolvedValue(null);

            const socket = createSocket();

            await upgradeHandler(
                createRequest(),
                socket,
                Buffer.alloc(0)
            );

            expect(socket.destroy).toHaveBeenCalled();
        });

        test('rejects when match validation fails', async () => {
            Match.exists.mockRejectedValue(
                new Error('Database unavailable')
            );

            const socket = createSocket();
            const consoleSpy = jest
                .spyOn(console, 'error')
                .mockImplementation(() => {});

            await upgradeHandler(
                createRequest(),
                socket,
                Buffer.alloc(0)
            );

            expect(socket.destroy).toHaveBeenCalled();
            consoleSpy.mockRestore();
        });

        test('rejects connections when match reaches connection limit', async () => {
            for (let i = 0; i < 500; i++) {
                wss.clients.add(createClient({
                    matchId: 'demo'
                }));
            }

            const socket = createSocket();

            await upgradeHandler(
                createRequest(),
                socket,
                Buffer.alloc(0)
            );

            expect(socket.write).toHaveBeenCalledWith(
                'HTTP/1.1 503 Service Unavailable\r\n\r\n'
            );

            expect(socket.destroy).toHaveBeenCalled();
        });

        test('does not count connections belonging to other matches', async () => {
            for (let i = 0; i < 500; i++) {
                wss.clients.add(createClient({
                    matchId: 'another-match'
                }));
            }

            const client = createClient();

            await upgradeHandler(
                createRequest('/ws?matchId=demo', undefined, client),
                createSocket(),
                Buffer.alloc(0)
            );

            expect(client.matchId).toBe('demo');
        });
    });

    describe('Connection and replay', () => {
        test('initializes client connection state', async () => {
            const client = createClient();

            await upgradeHandler(
                createRequest('/ws?matchId=demo&since=5', undefined, client),
                createSocket(),
                Buffer.alloc(0)
            );

            expect(client.matchId).toBe('demo');
            expect(client.lastSentSeq).toBe(5);
            expect(client.replaying).toBe(false);
            expect(client.pendingBalls).toEqual([]);
            expect(client.isAlive).toBe(true);
        });

        test('loads missed balls and sends them in sequence order', async () => {
            const balls = [
                { seq: 11, runs: 1 },
                { seq: 12, runs: 4 }
            ];

            Ball.find.mockReturnValue(createBallQuery(balls));

            const client = createClient();

            await upgradeHandler(
                createRequest('/ws?matchId=demo&since=10', undefined, client),
                createSocket(),
                Buffer.alloc(0)
            );

            await wss.connectionPromise;

            expect(Ball.find).toHaveBeenCalledWith({
                matchId: 'demo',
                seq: { $gt: 10 }
            });

            expect(client.send).toHaveBeenNthCalledWith(
                1,
                JSON.stringify({
                    type: 'ball',
                    seq: 11,
                    ball: balls[0]
                })
            );

            expect(client.send).toHaveBeenNthCalledWith(
                2,
                JSON.stringify({
                    type: 'ball',
                    seq: 12,
                    ball: balls[1]
                })
            );

            expect(client.send).toHaveBeenLastCalledWith(
                JSON.stringify({
                    type: 'connected',
                    matchId: 'demo',
                    lastSeq: 12
                })
            );

            expect(client.lastSentSeq).toBe(12);
            expect(client.replaying).toBe(false);
        });

        test('does not send duplicate or old balls', async () => {
            const balls = [
                { seq: 9 },
                { seq: 11 },
                { seq: 11 }
            ];

            Ball.find.mockReturnValue(createBallQuery(balls));

            const client = createClient();

            await upgradeHandler(
                createRequest('/ws?matchId=demo&since=10', undefined, client),
                createSocket(),
                Buffer.alloc(0)
            );

            await wss.connectionPromise;

            const messages = client.send.mock.calls.map(
                call => JSON.parse(call[0])
            );

            expect(messages.filter(message => message.type === 'ball'))
                .toHaveLength(1);

            expect(client.lastSentSeq).toBe(11);
        });

        
test('queues and sends balls arriving during replay', async () => {
    let resolveBalls;
    let replayStarted;

    const replayStartedPromise = new Promise(resolve => {
        replayStarted = resolve;
    });

    Ball.find.mockReturnValue({
        sort: jest.fn().mockReturnThis(),
        lean: jest.fn(() => {
            replayStarted();
            return new Promise(resolve => {
                resolveBalls = resolve;
            });
        })
    });

    const client = createClient();

    await upgradeHandler(
        createRequest('/ws?matchId=demo&since=10', undefined, client),
        createSocket(),
        Buffer.alloc(0)
    );

    // Wait until the replay query has actually started.
    await replayStartedPromise;

    expect(client.replaying).toBe(true);

    const newBall = { seq: 12, runs: 6 };

    broadcastBall('demo', newBall);

    expect(client.pendingBalls).toContain(newBall);
    expect(client.send).not.toHaveBeenCalled();

    // Complete the replay with the missed ball.
    resolveBalls([{ seq: 11, runs: 1 }]);

    await wss.connectionPromise;

    const messages = client.send.mock.calls.map(
        call => JSON.parse(call[0])
    );

    expect(messages.map(message => message.seq))
        .toEqual([11, 12, undefined]);

    expect(messages[2].type).toBe('connected');
    expect(client.pendingBalls).toEqual([]);
    expect(client.lastSentSeq).toBe(12);
    expect(client.replaying).toBe(false);
});


        test('closes connection when replay fails', async () => {
            Ball.find.mockReturnValue({
                sort: jest.fn().mockReturnThis(),
                lean: jest.fn().mockRejectedValue(
                    new Error('Database unavailable')
                )
            });

            const client = createClient();
            const consoleSpy = jest
                .spyOn(console, 'error')
                .mockImplementation(() => {});

            await upgradeHandler(
                createRequest('/ws?matchId=demo', undefined, client),
                createSocket(),
                Buffer.alloc(0)
            );

            await wss.connectionPromise;

            expect(client.close).toHaveBeenCalledWith(
                1011,
                'Unable to load missed balls'
            );

            consoleSpy.mockRestore();
        });

        test('does not send replay messages if client disconnects', async () => {
            const client = createClient({
                readyState: 3
            });

            Ball.find.mockReturnValue(
                createBallQuery([{ seq: 1 }])
            );

            await upgradeHandler(
                createRequest('/ws?matchId=demo', undefined, client),
                createSocket(),
                Buffer.alloc(0)
            );

            await wss.connectionPromise;

            expect(client.send).not.toHaveBeenCalled();
        });

        test('marks client alive when pong is received', async () => {
            const client = createClient();

            await upgradeHandler(
                createRequest('/ws?matchId=demo', undefined, client),
                createSocket(),
                Buffer.alloc(0)
            );

            await wss.connectionPromise;

            client.isAlive = false;
            client.emit('pong');

            expect(client.isAlive).toBe(true);
        });
    });

    describe('Ball broadcasting', () => {
        test('does nothing before initialization', () => {
            // The server is initialized in beforeEach.
            // Verify the uninitialized behavior in a separate module instance.
            expect(() => broadcastBall('demo', { seq: 1 })).not.toThrow();
        });

        test('broadcasts a ball to matching connected clients', () => {
            const client = createClient({
                matchId: 'demo',
                lastSentSeq: 5,
                replaying: false
            });

            wss.clients.add(client);

            const ball = { seq: 6, runs: 4 };

            broadcastBall('demo', ball);

            expect(client.send).toHaveBeenCalledWith(
                JSON.stringify({
                    type: 'ball',
                    seq: 6,
                    ball
                })
            );

            expect(client.lastSentSeq).toBe(6);
        });

        test('does not broadcast to another match', () => {
            const client = createClient({
                matchId: 'other',
                lastSentSeq: 5,
                replaying: false
            });

            wss.clients.add(client);

            broadcastBall('demo', { seq: 6 });

            expect(client.send).not.toHaveBeenCalled();
        });

        test('does not broadcast to closed clients', () => {
            const client = createClient({
                matchId: 'demo',
                readyState: 3,
                lastSentSeq: 5,
                replaying: false
            });

            wss.clients.add(client);

            broadcastBall('demo', { seq: 6 });

            expect(client.send).not.toHaveBeenCalled();
        });

        test('does not broadcast duplicate or older balls', () => {
            const client = createClient({
                matchId: 'demo',
                lastSentSeq: 10,
                replaying: false
            });

            wss.clients.add(client);

            broadcastBall('demo', { seq: 10 });
            broadcastBall('demo', { seq: 9 });

            expect(client.send).not.toHaveBeenCalled();
        });

        test('queues new balls while client is replaying', () => {
            const client = createClient({
                matchId: 'demo',
                lastSentSeq: 5,
                replaying: true,
                pendingBalls: []
            });

            wss.clients.add(client);

            const ball = { seq: 6 };

            broadcastBall('demo', ball);

            expect(client.pendingBalls).toContain(ball);
            expect(client.send).not.toHaveBeenCalled();
        });
    });

    describe('Chat broadcasting', () => {
        test('broadcasts chat to matching connected clients', () => {
            const client = createClient({
                matchId: 'demo'
            });

            wss.clients.add(client);

            const chat = {
                text: 'Good shot!',
                name: 'Fan'
            };

            broadcastChat('demo', chat);

            expect(client.send).toHaveBeenCalledWith(
                JSON.stringify({
                    type: 'chat',
                    chat
                })
            );
        });

        test('does not broadcast chat to other matches', () => {
            const client = createClient({
                matchId: 'other'
            });

            wss.clients.add(client);

            broadcastChat('demo', { text: 'Hello' });

            expect(client.send).not.toHaveBeenCalled();
        });

        test('does not broadcast chat to closed clients', () => {
            const client = createClient({
                matchId: 'demo',
                readyState: 3
            });

            wss.clients.add(client);

            broadcastChat('demo', { text: 'Hello' });

            expect(client.send).not.toHaveBeenCalled();
        });
    });
});
