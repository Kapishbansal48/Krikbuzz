import { useEffect, useRef, useState } from 'react';

const WS_BASE_URL =
    import.meta.env.VITE_WS_BASE_URL || 'ws://localhost:5000/ws';

export function useLiveMatch(matchId, initialSeq = 0, onBall, onChat) {
    
    const lastSeqRef = useRef(initialSeq);
    const onBallRef = useRef(onBall);
    const onChatRef = useRef(onChat);

    const [connectionStatus, setConnectionStatus] = useState('disconnected');

    useEffect(() => {
        onBallRef.current = onBall;
        onChatRef.current = onChat;
    }, [onBall, onChat]);

    useEffect(() => {
        if (!matchId) return;

        lastSeqRef.current = initialSeq;

        let socket;
        let reconnectTimer;
        let reconnectDelay = 1000;
        let shouldReconnect = true;

        const connect = () => {
            const url =
                `${WS_BASE_URL}?matchId=${encodeURIComponent(matchId)}` +
                `&since=${lastSeqRef.current}`;

            socket = new WebSocket(url);
            setConnectionStatus('connecting');

            socket.onopen = () => {
                setConnectionStatus('connected');
                reconnectDelay = 1000;
                console.log('WebSocket connected');
            };

            socket.onmessage = (event) => {
                try {
                    const message = JSON.parse(event.data);

                    if (message.type === 'ball' && message.ball) {
                        if (message.seq <= lastSeqRef.current) return;

                        lastSeqRef.current = message.seq;
                        onBallRef.current?.(message.ball);
                    }

                    if (message.type === 'chat' && message.chat) {
                        onChatRef.current?.(message.chat);
                    }

                    if (message.type === 'connected') {
                        lastSeqRef.current = Math.max(
                            lastSeqRef.current,
                            message.lastSeq || 0
                        );
                    }
                } catch (error) {
                    console.error('WebSocket message error:', error);
                }
            };

            socket.onerror = (error) => {
                console.error('WebSocket error:', error);
                setConnectionStatus('error');
            };

            socket.onclose = () => {
                setConnectionStatus('disconnected');

                if (shouldReconnect) {
                    reconnectTimer = setTimeout(() => {
                        reconnectDelay = Math.min(
                            reconnectDelay * 2,
                            10000
                        );
                        connect();
                    }, reconnectDelay);
                }
            };
        };

        connect();

        return () => {
            shouldReconnect = false;
            clearTimeout(reconnectTimer);

            if (socket) socket.close();
        };
    }, [matchId]);

    return connectionStatus;
}
