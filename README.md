# ZK Hide & Seek 🎯

A zero-knowledge proof-powered multiplayer game built on Stellar blockchain where one player hides and another seeks, with cryptographic guarantees ensuring fair play without revealing the hider's location until found.

## 🏆 Stellar Hacks: ZK Gaming Submission

**Live Demo**: https://zk-hide-seek.vercel.app  
**WebSocket Server**: wss://zk-hide-seek.railway.app  
**Video Demo**: [Your video URL]  
**Contract Address**: `CBP3BDYZVK6NQBDOE6YZWLA4UNVGBTO5GVBCZPQBK2OVRBGJQK56PW75`  
**Network**: Stellar Testnet

> **Note**: Replace the URLs above with your actual deployment URLs after following the [Deployment Guide](./DEPLOYMENT_GUIDE.md)

---

## 🎮 What is ZK Hide & Seek?

ZK Hide & Seek is a two-player game that demonstrates zero-knowledge proofs as a core gameplay primitive. The hider commits to a secret location on a grid using cryptographic commitments, and the seeker tries to find them by making guesses. The game uses ZK proofs to:

- **Hide Information**: The hider's position remains cryptographically hidden until found
- **Prove Validity**: Each guess receives a provably correct distance without revealing the location
- **Fair Resolution**: Win/lose conditions are verified on-chain with cryptographic guarantees
- **Prevent Cheating**: The hider cannot change their position after committing

### Why ZK Matters Here

Without ZK proofs, this game would require:
- A trusted server to store the hidden location (centralization risk)
- Players to trust each other not to cheat (no verification)
- Post-game disputes about whether the hider moved (no proof of commitment)

With ZK proofs, the game is **trustless by design** — the blockchain verifies everything.

---

## 🎯 How It Works

### Game Flow

1. **Hider's Turn**:
   - Chooses a secret location on a 10x10 grid
   - Generates a cryptographic commitment using Poseidon hash
   - Commits to the blockchain (location stays hidden)

2. **Seeker's Turn**:
   - Makes guesses by clicking grid cells
   - Receives Manhattan distance to the hidden location
   - Has 20 turns to find the hider

3. **Resolution**:
   - If seeker finds the location (distance = 0): **Seeker wins**
   - If 20 turns expire without finding: **Hider wins**
   - All outcomes are verified on-chain

### ZK Proof System

```
Commitment = Poseidon(row, col, salt)

For each guess:
  1. Seeker submits guess (row, col)
  2. Hider calculates: distance = |hider_row - guess_row| + |hider_col - guess_col|
  3. Hider generates ZK proof: "I know (row, col, salt) such that:
     - Poseidon(row, col, salt) = commitment
     - distance = |row - guess_row| + |col - guess_col|"
  4. Smart contract verifies proof
  5. Distance revealed to seeker (location stays hidden)
```

---

## 🏗️ Architecture

### Smart Contract (Rust/Soroban)

Located in `contracts/src/lib.rs`:

- **Game State Management**: Tracks active games, commitments, and guesses
- **ZK Proof Verification**: Uses Stellar Protocol 25 (X-Ray) BN254 operations
- **Fair Resolution**: Enforces game rules on-chain
- **Game Hub Integration**: Calls `start_game()` and `end_game()` in hub contract

### ZK Circuit (Noir)

Located in `circuits/src/main.nr`:

```noir
fn main(
    row: Field,
    col: Field,
    salt: Field,
    guess_row: pub Field,
    guess_col: pub Field,
    commitment: pub Field,
    distance: pub Field
) {
    // Verify commitment
    let computed = poseidon::bn254::hash_2([row, col, salt]);
    assert(computed == commitment);
    
    // Verify distance calculation
    let computed_distance = abs_diff(row, guess_row) + abs_diff(col, guess_col);
    assert(computed_distance == distance);
}
```

### Frontend (React + TypeScript)

- **Real-time Multiplayer**: WebSocket-based turn system
- **Wallet Integration**: Freighter wallet support with manual fallback
- **Responsive UI**: Clean, modern interface with Tailwind CSS
- **State Management**: React hooks with optimistic updates

### Backend (Node.js WebSocket Server)

- **Turn-Based Messaging**: Request-response pattern for guesses
- **Game Persistence**: In-memory storage with automatic cleanup
- **Reconnection Support**: Games survive temporary disconnections
- **Demo Mode**: Works without blockchain for testing

---

## 🚀 Quick Start

### Prerequisites

- Node.js 18+
- Rust & Cargo
- Stellar CLI (`stellar-cli`)
- Noir (`nargo`)
- Freighter Wallet (browser extension)

### Installation

```bash
# Clone the repository
git clone https://github.com/yourusername/zk-hide-seek
cd zk-hide-seek

# Install dependencies
npm install

# Install server dependencies
cd server
npm install
cd ..
```

### Deploy Smart Contract

```bash
# Build contract
cd contracts
cargo build --target wasm32-unknown-unknown --release

# Deploy to Stellar Testnet
stellar contract deploy \
  --wasm target/wasm32-unknown-unknown/release/zk_hide_seek.wasm \
  --source YOUR_SECRET_KEY \
  --network testnet

# Copy the contract address to .env
```

### Configure Environment

Create `.env` file:

```env
VITE_CONTRACT_ADDRESS=YOUR_CONTRACT_ADDRESS
VITE_RPC_URL=https://soroban-testnet.stellar.org
VITE_NETWORK_PASSPHRASE=Test SDF Network ; September 2015
VITE_WS_URL=ws://localhost:8080
```

### Run the Application

```bash
# Terminal 1: Start WebSocket server
cd server
node index.js

# Terminal 2: Start frontend
npm run dev
```

Open `http://localhost:5173` in two different browsers (or incognito windows) to play!

---

## 🌐 Production Deployment

This project is configured for easy deployment:

- **Frontend**: Deploy to Vercel with one click
- **Backend**: Deploy to Railway with automatic detection
- **Full Guide**: See [DEPLOYMENT_GUIDE.md](./DEPLOYMENT_GUIDE.md) for step-by-step instructions

### Quick Deploy

[![Deploy with Vercel](https://vercel.com/button)](https://vercel.com/new/clone?repository-url=https://github.com/yourusername/zk-hide-seek)

[![Deploy on Railway](https://railway.app/button.svg)](https://railway.app/new/template?template=https://github.com/yourusername/zk-hide-seek)

**Important**: After deploying, update the `VITE_WS_URL` environment variable in Vercel to point to your Railway WebSocket server URL (format: `wss://your-app.railway.app`)

---

## 🎮 How to Play

### As Hider

1. Click "Create Game" and connect your wallet
2. Click any cell on the grid to hide
3. Share the Game ID with the seeker
4. Wait for the seeker to make guesses
5. Watch as they try to find you!

### As Seeker

1. Click "Join Game" and enter the Game ID
2. Connect your wallet
3. Click cells to make guesses
4. Use the distance hints to narrow down the location
5. Find the hider within 20 turns to win!

### Distance Hints

- **0**: You found them! 🎉
- **1-3**: Very close! 🔥
- **4-6**: Getting warmer 🌡️
- **7-10**: Still far 🧊
- **11+**: Very far ❄️

---

## 🔧 Technical Highlights

### Protocol 25 (X-Ray) Integration

This game leverages Stellar's new cryptographic primitives:

- **BN254 Elliptic Curve**: For efficient ZK proof verification
- **Poseidon Hash**: For secure, ZK-friendly commitments
- **On-chain Verification**: Proofs verified directly in smart contract

### Turn-Based Architecture

Clean request-response pattern prevents race conditions:

```typescript
// Seeker makes guess
seeker → server → hider: guess_request { row, col }

// Hider calculates and proves
hider → server → seeker: guess_response { row, col, distance, proof }

// Contract verifies proof on-chain
```

### State Management

Uses React's functional update pattern to prevent infinite loops:

```typescript
setGameState(prev => {
    // All state access through 'prev'
    // No external dependencies
    return { ...prev, updates };
});
```

---

## 📊 Game Hub Integration

The contract integrates with the Stellar Game Hub:

```rust
// Contract: CB4VZAT2U3UC6XFK3N23SKRF2NDCMP3QHJYMCHHFMZO7MRQO6DQ2EMYG

pub fn create_game(env: Env, hider: Address) -> u64 {
    let game_id = generate_game_id(&env);
    
    // Call game hub
    game_hub::start_game(&env, game_id);
    
    // Initialize game state
    // ...
    
    game_id
}

pub fn resolve_game(env: Env, game_id: u64, winner: Address) {
    // Verify game state
    // ...
    
    // Call game hub
    game_hub::end_game(&env, game_id, winner);
}
```

---

## 🧪 Testing

### Run Unit Tests

```bash
# Contract tests
cd contracts
cargo test

# Circuit tests
cd circuits
nargo test

# Frontend tests
npm test
```

### Manual Testing

1. **Demo Mode**: Play without blockchain (instant feedback)
2. **Testnet Mode**: Full blockchain integration with XLM testnet tokens
3. **Two-Player**: Test with two browsers/devices

---

## 🎥 Video Demo

[Link to 2-3 minute video demonstration]

The video covers:
- Game overview and ZK mechanics
- Live gameplay demonstration
- Technical architecture walkthrough
- Smart contract interaction
- ZK proof generation and verification

---

## 📝 Future Enhancements

- [ ] Multiple grid sizes (5x5, 15x15, 20x20)
- [ ] Power-ups (reveal hints, extra turns)
- [ ] Ranked matchmaking
- [ ] Tournament mode
- [ ] NFT rewards for winners
- [ ] Mobile app (React Native)
- [ ] Spectator mode
- [ ] Replay system

---

## 🤝 Contributing

Contributions are welcome! Please feel free to submit a Pull Request.

---

## 📄 License

MIT License - see LICENSE file for details

---

## 🙏 Acknowledgments

- **Stellar Development Foundation** for Protocol 25 and ZK primitives
- **Noir Team** for the ZK circuit framework
- **Stellar Game Studio** for the development toolkit
- **Stellar Hacks** for organizing this hackathon

---

## 📞 Contact

- GitHub: [@yourusername](https://github.com/yourusername)
- Twitter: [@yourhandle](https://twitter.com/yourhandle)
- Discord: yourname#1234

---

**Built with ❤️ for Stellar Hacks: ZK Gaming**
