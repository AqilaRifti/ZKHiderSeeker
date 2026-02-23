// WebSocket hook for real-time game synchronization
import { useEffect, useRef, useCallback, useState } from 'react';

const WS_URL = import.meta.env.VITE_WS_URL || 'ws://localhost:8080';

interface UseGameSyncOptions {
    gameId: string | null;
    onGameUpdate?: (state: any) => void;
    enabled?: boolean;
}

export function useGameSync({ gameId, onGameUpdate, enabled = true }: UseGameSyncOptions) {
    const wsRef = useRef<WebSocket | null>(null);
    const reconnectTimeoutRef = useRef<NodeJS.Timeout | undefined>(undefined);
    const [isConnected, setIsConnected] = useState(false);
    const [lastUpdate, setLastUpdate] = useState<number>(0);

    // Function to push state update (for demo games)
    const pushStateUpdate = useCallback((state: any) => {
        if (wsRef.current?.readyState === WebSocket.OPEN && gameId) {
            wsRef.current.send(JSON.stringify({
                type: 'update_state',
                gameId,
                state,
            }));
        }
    }, [gameId]);

    const connect = useCallback(() => {
        if (!enabled || !gameId) return;

        // Don't reconnect if already connected
        if (wsRef.current?.readyState === WebSocket.OPEN) return;

        console.log('🔌 Connecting to WebSocket server...');

        try {
            const ws = new WebSocket(WS_URL);

            ws.onopen = () => {
                console.log('✅ WebSocket connected');
                setIsConnected(true);

                // Subscribe to game updates
                ws.send(JSON.stringify({
                    type: 'subscribe',
                    gameId,
                }));
            };

            ws.onmessage = (event) => {
                try {
                    const message = JSON.parse(event.data);

                    switch (message.type) {
                        case 'game_update':
                            setLastUpdate(message.timestamp);
                            if (onGameUpdate) {
                                onGameUpdate(message.state);
                            }
                            break;

                        case 'subscribed':
                            console.log(`✅ Subscribed to game ${message.gameId}`);
                            break;

                        case 'pong':
                            // Keep-alive response
                            break;
                    }
                } catch (error) {
                    console.error('Error parsing WebSocket message:', error);
                }
            };

            ws.onerror = (error) => {
                console.error('❌ WebSocket error:', error);
            };

            ws.onclose = () => {
                console.log('🔌 WebSocket disconnected');
                setIsConnected(false);
                wsRef.current = null;

                // Attempt to reconnect after 3 seconds
                if (enabled && gameId) {
                    reconnectTimeoutRef.current = setTimeout(() => {
                        console.log('🔄 Attempting to reconnect...');
                        connect();
                    }, 3000);
                }
            };

            wsRef.current = ws;
        } catch (error) {
            console.error('Failed to create WebSocket:', error);
            setIsConnected(false);
        }
    }, [gameId, enabled, onGameUpdate]);

    // Connect when gameId changes or enabled changes
    useEffect(() => {
        if (enabled && gameId) {
            connect();
        }

        return () => {
            // Cleanup on unmount or when gameId changes
            if (wsRef.current) {
                if (gameId) {
                    wsRef.current.send(JSON.stringify({
                        type: 'unsubscribe',
                        gameId,
                    }));
                }
                wsRef.current.close();
                wsRef.current = null;
            }

            if (reconnectTimeoutRef.current) {
                clearTimeout(reconnectTimeoutRef.current);
            }
        };
    }, [gameId, enabled, connect]);

    // Keep-alive ping every 30 seconds
    useEffect(() => {
        if (!isConnected || !wsRef.current) return;

        const pingInterval = setInterval(() => {
            if (wsRef.current?.readyState === WebSocket.OPEN) {
                wsRef.current.send(JSON.stringify({ type: 'ping' }));
            }
        }, 30000);

        return () => clearInterval(pingInterval);
    }, [isConnected]);

    return {
        isConnected,
        lastUpdate,
        pushStateUpdate,
    };
}
