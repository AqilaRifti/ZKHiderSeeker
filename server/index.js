// WebSocket Server for ZK Hide & Seek
import { WebSocketServer } from 'ws';
import * as StellarSdk from '@stellar/stellar-sdk';
import * as SorobanRpc from '@stellar/stellar-sdk/rpc';
import dotenv from 'dotenv';

dotenv.config({ path: '../.env' });

const PORT = process.env.PORT || process.env.WS_PORT || 8080;
const CONTRACT_ID = process.env.VITE_CONTRACT_ADDRESS;
const RPC_URL = process.env.VITE_RPC_URL || 'https://soroban-testnet.stellar.org';

// Initialize Soroban RPC
const server = new SorobanRpc.Server(RPC_URL);

// Store active games and their subscribers
const games = new Map(); // gameId -> { state, subscribers: Set<WebSocket>, pollInterval, lastActivity }
const demoGames = new Map(); // gameId -> { state, lastActivity }

// Cleanup old demo games every 5 minutes
setInterval(() => {
    const now = Date.now();
    const THIRTY_MINUTES = 30 * 60 * 1000; // Keep games for 30 minutes
    const FIVE_MINUTES = 5 * 60 * 1000; // Clean up games with no subscribers after 5 min

    // Clean up demo games
    demoGames.forEach((game, gameId) => {
        if (now - game.lastActivity > THIRTY_MINUTES) {
            console.log(`🧹 Cleaning up old demo game ${gameId}`);
            demoGames.delete(gameId);
            games.delete(gameId);
        }
    });

    // Clean up games with no subscribers after 5 minutes
    games.forEach((game, gameId) => {
        if (game.subscribers.size === 0 && game.lastActivity) {
            if (now - game.lastActivity > FIVE_MINUTES) {
                console.log(`🧹 Cleaning up inactive game ${gameId} (no subscribers for 5 min)`);
                if (game.pollInterval) {
                    clearInterval(game.pollInterval);
                }
                games.delete(gameId);
                demoGames.delete(gameId);
            }
        }
    });
}, 60 * 1000); // Run every minute

// WebSocket server
const wss = new WebSocketServer({ port: PORT });

console.log(`🚀 WebSocket server running on ws://localhost:${PORT}`);
console.log(`📡 Watching contract: ${CONTRACT_ID}`);

// Parse ScVal to JavaScript value
function parseScVal(scVal) {
    if (!scVal) return null;

    switch (scVal.switch().name) {
        case 'scvU32':
            return scVal.u32();
        case 'scvU64':
            return Number(scVal.u64());
        case 'scvI32':
            return scVal.i32();
        case 'scvBool':
            return scVal.b();
        case 'scvVoid':
            return null;
        case 'scvAddress':
            return StellarSdk.Address.fromScVal(scVal).toString();
        case 'scvBytes':
            return scVal.bytes();
        case 'scvVec':
            const vec = scVal.vec();
            if (!vec) return [];
            return vec.map(parseScVal);
        case 'scvMap':
            const map = scVal.map();
            if (!map) return {};
            const result = {};
            map.forEach(entry => {
                const key = parseScVal(entry.key());
                const val = parseScVal(entry.val());
                result[key] = val;
            });
            return result;
        default:
            return null;
    }
}

// Fetch game state from blockchain
async function fetchGameState(gameId) {
    try {
        const contract = new StellarSdk.Contract(CONTRACT_ID);
        const operation = contract.call(
            'get_game',
            StellarSdk.nativeToScVal(BigInt(gameId), { type: 'u64' })
        );

        const tempKeypair = StellarSdk.Keypair.random();
        const tempAccount = new StellarSdk.Account(tempKeypair.publicKey(), '0');

        const transaction = new StellarSdk.TransactionBuilder(tempAccount, {
            fee: StellarSdk.BASE_FEE,
            networkPassphrase: StellarSdk.Networks.TESTNET,
        })
            .addOperation(operation)
            .setTimeout(30)
            .build();

        const simulateResponse = await server.simulateTransaction(transaction);

        if (SorobanRpc.Api.isSimulationError(simulateResponse)) {
            return null;
        }

        if (simulateResponse.result) {
            return parseScVal(simulateResponse.result.retval);
        }

        return null;
    } catch (error) {
        console.error(`Failed to fetch game ${gameId}:`, error.message);
        return null;
    }
}

// Check if a game ID is for a demo game (non-numeric)
function isDemoGame(gameId) {
    return isNaN(parseInt(gameId)) || !/^\d+$/.test(gameId);
}

// Broadcast game state to all subscribers
function broadcastGameState(gameId, state) {
    const game = games.get(gameId);
    if (!game) return;

    const message = JSON.stringify({
        type: 'game_update',
        gameId,
        state,
        timestamp: Date.now(),
    });

    let sentCount = 0;
    game.subscribers.forEach(ws => {
        if (ws.readyState === 1) { // OPEN
            ws.send(message);
            sentCount++;
        }
    });

    if (sentCount > 0) {
        console.log(`📤 Broadcasted ${state.type || 'update'} for game ${gameId} to ${sentCount} clients`);
    }
}

// Poll a specific game for updates
async function pollGame(gameId) {
    const newState = await fetchGameState(gameId);

    if (!newState) {
        console.log(`⚠️  Game ${gameId} not found on blockchain`);
        return;
    }

    const game = games.get(gameId);
    const oldState = game?.state;

    // Check if state changed
    const stateChanged = !oldState ||
        JSON.stringify(oldState) !== JSON.stringify(newState);

    if (stateChanged) {
        console.log(`🔄 Game ${gameId} state changed:`, {
            phase: newState.phase?.name || newState.phase,
            seeker: newState.seeker ? 'joined' : 'waiting',
            turns: newState.turns_taken || 0,
        });

        // Update stored state
        if (game) {
            game.state = newState;
        }

        // Broadcast to subscribers
        broadcastGameState(gameId, newState);
    }
}

// Start polling a game (only for blockchain games)
function startPolling(gameId) {
    // Skip polling for demo games
    if (isDemoGame(gameId)) {
        console.log(`🎮 Demo game ${gameId} - no blockchain polling needed`);
        return;
    }

    if (!games.has(gameId)) {
        games.set(gameId, {
            state: null,
            subscribers: new Set(),
            pollInterval: null,
            lastActivity: Date.now(),
        });
    }

    const game = games.get(gameId);

    // Don't start multiple intervals
    if (game.pollInterval) return;

    // Initial fetch
    pollGame(gameId);

    // Poll every 2 seconds
    game.pollInterval = setInterval(() => {
        pollGame(gameId);
    }, 2000);

    console.log(`👀 Started polling blockchain game ${gameId}`);
}

// Stop polling a game (but keep demo games in memory)
function stopPolling(gameId) {
    const game = games.get(gameId);
    if (!game) return;

    if (game.pollInterval) {
        clearInterval(game.pollInterval);
        game.pollInterval = null;
    }

    // For demo games, keep them in memory even with no subscribers
    // They'll be cleaned up by the 5-minute timeout
    if (isDemoGame(gameId)) {
        console.log(`💾 Keeping demo game ${gameId} in memory (no subscribers)`);
        return;
    }

    // For blockchain games, remove if no subscribers
    if (game.subscribers.size === 0) {
        games.delete(gameId);
        console.log(`🛑 Stopped polling blockchain game ${gameId}`);
    }
}

// Handle WebSocket connections
wss.on('connection', (ws) => {
    console.log('🔌 New client connected');

    let subscribedGames = new Set();

    ws.on('message', async (data) => {
        try {
            const message = JSON.parse(data.toString());

            switch (message.type) {
                case 'subscribe':
                    const gameId = message.gameId;
                    console.log(`📥 Client subscribing to game ${gameId}`);

                    // Add to game subscribers
                    if (!games.has(gameId)) {
                        games.set(gameId, {
                            state: null,
                            subscribers: new Set(),
                            pollInterval: null,
                            lastActivity: Date.now(),
                        });
                    }

                    const game = games.get(gameId);
                    game.subscribers.add(ws);
                    game.lastActivity = Date.now();
                    subscribedGames.add(gameId);

                    // For demo games, check if we have cached state
                    if (isDemoGame(gameId)) {
                        const demoGame = demoGames.get(gameId);
                        if (demoGame && demoGame.state) {
                            console.log(`📦 Sending cached state for demo game ${gameId}`);
                            game.state = demoGame.state;
                            ws.send(JSON.stringify({
                                type: 'game_update',
                                gameId,
                                state: demoGame.state,
                                timestamp: Date.now(),
                            }));
                        }
                    } else {
                        // For blockchain games, start polling
                        startPolling(gameId);

                        // Send current state immediately if available
                        if (game.state) {
                            ws.send(JSON.stringify({
                                type: 'game_update',
                                gameId,
                                state: game.state,
                                timestamp: Date.now(),
                            }));
                        } else {
                            // Fetch and send
                            const state = await fetchGameState(gameId);
                            if (state) {
                                game.state = state;
                                ws.send(JSON.stringify({
                                    type: 'game_update',
                                    gameId,
                                    state,
                                    timestamp: Date.now(),
                                }));
                            }
                        }
                    }

                    ws.send(JSON.stringify({
                        type: 'subscribed',
                        gameId,
                    }));
                    break;

                case 'unsubscribe':
                    const unsubGameId = message.gameId;
                    console.log(`📤 Client unsubscribing from game ${unsubGameId}`);

                    const unsubGame = games.get(unsubGameId);
                    if (unsubGame) {
                        unsubGame.subscribers.delete(ws);
                        subscribedGames.delete(unsubGameId);

                        // Don't immediately delete - keep for reconnections
                        // Will be cleaned up by timeout if inactive
                        if (unsubGame.subscribers.size === 0) {
                            console.log(`⏸️  Game ${unsubGameId} has no subscribers (keeping in memory)`);
                        }
                    }
                    break;

                case 'ping':
                    ws.send(JSON.stringify({ type: 'pong' }));
                    break;

                case 'update_state':
                    // Handle different message types for turn-based system
                    const updateGameId = message.gameId;
                    const messageData = message.state || message;
                    const messageType = messageData.type || 'game_update';

                    console.log(`📝 Received ${messageType} for game ${updateGameId}`);

                    // Get current game
                    const updateGame = games.get(updateGameId);
                    if (!updateGame) {
                        console.warn(`Game ${updateGameId} not found`);
                        break;
                    }

                    // For guess_request and guess_response, just broadcast immediately
                    // No need to merge state - these are turn-based messages
                    if (messageType === 'guess_request' || messageType === 'guess_response') {
                        broadcastGameState(updateGameId, messageData);
                        break;
                    }

                    // For game_state updates, store and broadcast
                    const currentDemoGame = demoGames.get(updateGameId);

                    // Update stored state
                    demoGames.set(updateGameId, {
                        state: messageData,
                        lastActivity: Date.now(),
                    });

                    if (updateGame) {
                        updateGame.state = messageData;
                        updateGame.lastActivity = Date.now();
                        broadcastGameState(updateGameId, messageData);
                    }
                    break;
            }
        } catch (error) {
            console.error('Error handling message:', error);
        }
    });

    ws.on('close', () => {
        console.log('🔌 Client disconnected');

        // Remove from all subscribed games but keep games in memory
        subscribedGames.forEach(gameId => {
            const game = games.get(gameId);
            if (game) {
                game.subscribers.delete(ws);

                if (game.subscribers.size === 0) {
                    console.log(`⏸️  Game ${gameId} has no subscribers (keeping in memory for reconnection)`);
                }
            }
        });
    });

    ws.on('error', (error) => {
        console.error('WebSocket error:', error);
    });
});

// Graceful shutdown
process.on('SIGINT', () => {
    console.log('\n🛑 Shutting down server...');

    // Stop all polling
    games.forEach((game, gameId) => {
        if (game.pollInterval) {
            clearInterval(game.pollInterval);
        }
    });

    wss.close(() => {
        console.log('✅ Server closed');
        process.exit(0);
    });
});
