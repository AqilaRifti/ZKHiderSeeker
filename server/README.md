# ZK Hide & Seek WebSocket Server

Real-time multiplayer synchronization server for ZK Hide & Seek.

## What It Does

- **Watches the Stellar blockchain** for game state changes
- **Pushes updates via WebSocket** to connected clients in real-time
- **Manages game subscriptions** - clients subscribe to specific game IDs
- **Efficient polling** - only polls games that have active subscribers

## Why We Need This

Without a backend:
- ❌ 3-second polling delay from each client
- ❌ Expensive RPC calls (every client polls independently)
- ❌ Poor user experience (not real-time)
- ❌ Not scalable

With WebSocket server:
- ✅ Instant updates (< 100ms)
- ✅ Single polling source (server polls once, broadcasts to all)
- ✅ Great UX (real-time multiplayer feel)
- ✅ Scalable (one server, many clients)

## Installation

```bash
cd server
npm install
```

## Running

### Development (with auto-reload)
```bash
npm run dev
```

### Production
```bash
npm start
```

## How It Works

1. **Client connects** to `ws://localhost:8080`
2. **Client subscribes** to a game ID
3. **Server starts polling** that game on the blockchain (every 2 seconds)
4. **When state changes**, server broadcasts update to all subscribers
5. **Client receives update** and updates UI instantly

## Protocol

### Client → Server

**Subscribe to game:**
```json
{
  "type": "subscribe",
  "gameId": "123"
}
```

**Unsubscribe from game:**
```json
{
  "type": "unsubscribe",
  "gameId": "123"
}
```

**Keep-alive ping:**
```json
{
  "type": "ping"
}
```

### Server → Client

**Game state update:**
```json
{
  "type": "game_update",
  "gameId": "123",
  "state": {
    "phase": "Seeking",
    "seeker": "GXXX...",
    "turns_taken": 5,
    ...
  },
  "timestamp": 1234567890
}
```

**Subscription confirmed:**
```json
{
  "type": "subscribed",
  "gameId": "123"
}
```

**Keep-alive response:**
```json
{
  "type": "pong"
}
```

## Configuration

Set in `.env` file:
- `WS_PORT` - WebSocket server port (default: 8080)
- `VITE_CONTRACT_ADDRESS` - Stellar contract address
- `VITE_RPC_URL` - Stellar RPC endpoint

## Architecture

```
┌─────────────┐         ┌──────────────┐         ┌─────────────┐
│   Client 1  │◄────────┤              │         │             │
│  (Browser)  │  WebSocket  WS Server  │◄────────┤  Stellar    │
└─────────────┘         │              │  Polls  │  Blockchain │
                        │              │         │             │
┌─────────────┐         │              │         └─────────────┘
│   Client 2  │◄────────┤              │
│  (Browser)  │  WebSocket              │
└─────────────┘         └──────────────┘
```

## Deployment

For production, deploy to:
- **Heroku** (easy, free tier available)
- **Railway** (modern, simple)
- **DigitalOcean App Platform**
- **AWS EC2** (more control)
- **Fly.io** (edge deployment)

Make sure to:
1. Set environment variables
2. Use `wss://` (secure WebSocket) in production
3. Configure CORS if needed
4. Set up monitoring/logging
