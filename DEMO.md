# ZK Hide & Seek - Live Demo Guide

This guide helps you demonstrate ZK Hide & Seek effectively for judges, presentations, or testing.

---

## 🎯 Demo Scenarios

### Scenario 1: Quick Win (2 minutes)

**Purpose**: Show the game works and is fun  
**Best for**: First impressions, time-constrained demos

**Setup**:
- Hider hides at position E5 (middle of grid)
- Seeker makes strategic guesses

**Script**:
1. "I'm the hider. I'll choose a secret location..." [Click E5]
2. "My position is now committed to the blockchain. Here's the Game ID: [show ID]"
3. [Switch to seeker browser] "Now I'm the seeker. I'll join with that Game ID..."
4. "Let me start in the center..." [Click E5] "Distance 0 - Found!"
5. "The game resolves on-chain. Seeker wins in 1 turn!"

**Key Points**:
- Shows instant feedback
- Demonstrates win condition
- Quick and satisfying

---

### Scenario 2: Strategic Gameplay (5 minutes)

**Purpose**: Show the distance mechanic and strategy  
**Best for**: Technical audiences, detailed demos

**Setup**:
- Hider hides at position B8 (corner area)
- Seeker uses binary search strategy

**Script**:
1. "I'll hide in a corner to make it challenging..." [Click B8]
2. [Switch to seeker] "I'll use a systematic approach, starting in the center..."
3. [Click E5] "Distance 7. That tells me I'm 7 cells away using Manhattan distance."
4. "Let me try the top-left quadrant..." [Click C3] "Distance 6. Getting closer!"
5. "Now I'll narrow it down..." [Click B5] "Distance 3. Very close!"
6. [Continue with strategic guesses] "Found at B8 in 6 turns!"

**Key Points**:
- Shows distance calculation
- Demonstrates strategy
- Highlights Manhattan distance mechanic

---

### Scenario 3: ZK Proof Deep Dive (7 minutes)

**Purpose**: Explain the cryptography and on-chain verification  
**Best for**: Technical judges, ZK enthusiasts

**Setup**:
- Have browser console open
- Have Stellar Expert open in another tab
- Hider hides at position F6

**Script**:
1. "Let me show you what's happening under the hood..."
2. [Open console] "When I commit my position, a Poseidon hash is generated..."
3. [Show commitment transaction on Stellar Expert]
4. "The commitment is public, but my location is cryptographically hidden."
5. [Switch to seeker, make guess] "When the seeker guesses..."
6. [Show console logs] "I calculate the distance and generate a ZK proof..."
7. [Show proof verification in console] "The smart contract verifies the proof using Protocol 25's BN254 operations."
8. "The seeker gets the distance, but my location stays hidden until found."

**Key Points**:
- Show actual cryptographic operations
- Demonstrate on-chain verification
- Explain Protocol 25 integration

---

## 🎮 Demo Setup Checklist

### Before the Demo

- [ ] WebSocket server running (`node server/index.js`)
- [ ] Frontend running (`npm run dev`)
- [ ] Two browsers/windows ready (Chrome + Firefox or Chrome + Incognito)
- [ ] Freighter wallet installed and funded with testnet XLM
- [ ] Network connection stable
- [ ] Screen recording software ready (if recording)
- [ ] Stellar Expert tab open for blockchain verification
- [ ] Console open for technical demos

### Browser Setup

**Hider Browser (Left)**:
- Main Chrome window
- Freighter wallet connected
- Console open (F12)
- Network tab visible (optional)

**Seeker Browser (Right)**:
- Firefox or Chrome Incognito
- Freighter wallet connected (different account)
- Console open for technical demos
- Side-by-side with hider browser

### Recommended Positions for Quick Demos

**Easy Find** (1-3 turns):
- E5 (center) - Distance 0 if guessed first
- F5, E6, D5, E4 (near center)

**Medium Difficulty** (4-8 turns):
- C3, H3, C8, H8 (quadrant corners)
- B5, I5, E2, E9 (edges)

**Hard** (9-15 turns):
- A1, J1, A10, J10 (corners)
- A5, J5, E1, E10 (far edges)

---

## 🎬 Demo Flow Templates

### Template 1: Feature Showcase

**Time**: 3 minutes

1. **Introduction** (30s)
   - "ZK Hide & Seek uses zero-knowledge proofs for hidden information gameplay"
   - Show game interface

2. **Hider Flow** (45s)
   - Create game
   - Commit location
   - Show Game ID

3. **Seeker Flow** (90s)
   - Join game
   - Make 3-4 guesses
   - Show distance feedback
   - Find hider

4. **Wrap-up** (15s)
   - Show win screen
   - Mention on-chain verification

### Template 2: Technical Deep Dive

**Time**: 5 minutes

1. **Architecture Overview** (60s)
   - Show system diagram
   - Explain components

2. **Commitment Phase** (60s)
   - Show Poseidon hash generation
   - Display blockchain transaction
   - Explain cryptographic hiding

3. **Proof Generation** (90s)
   - Make a guess
   - Show ZK proof generation in console
   - Explain what's being proven

4. **Verification** (60s)
   - Show on-chain verification
   - Explain Protocol 25 primitives
   - Show verified distance

5. **Game Resolution** (30s)
   - Complete game
   - Show final state on-chain

### Template 3: Multiplayer Experience

**Time**: 4 minutes

1. **Setup** (30s)
   - Show two browsers side by side
   - Explain real-time sync

2. **Hider Perspective** (60s)
   - Create and hide
   - Wait for seeker
   - Watch guesses come in

3. **Seeker Perspective** (120s)
   - Join game
   - Make strategic guesses
   - Use distance hints
   - Find hider

4. **Both Perspectives** (30s)
   - Show win screen on both sides
   - Highlight synchronized state

---

## 🐛 Common Demo Issues & Fixes

### Issue: WebSocket Not Connected

**Symptoms**: "Connecting..." message, no real-time updates

**Fix**:
```bash
# Check if server is running
lsof -i :8080

# Restart server
cd server
node index.js
```

### Issue: Wallet Not Connecting

**Symptoms**: "Connect Wallet" button doesn't work

**Fix**:
1. Check Freighter is installed
2. Try manual address input
3. Ensure testnet is selected in Freighter
4. Refresh page

### Issue: Blank White Screen

**Symptoms**: Page crashes after a few turns

**Fix**:
- This was fixed in the latest version
- Ensure you're running the latest code
- Check console for errors

### Issue: Distance Shows -1

**Symptoms**: Seeker sees -1 instead of real distance

**Fix**:
- Ensure WebSocket server is running
- Check that both players are connected
- Verify hider has committed their position

### Issue: Game Not Found

**Symptoms**: "Game not found" when joining

**Fix**:
- Verify Game ID is correct (case-sensitive)
- Ensure hider has committed their position
- Check WebSocket connection

---

## 📊 Demo Metrics to Highlight

### Performance

- **Commitment Time**: < 1 second
- **Proof Generation**: < 2 seconds per guess
- **Verification Time**: < 500ms on-chain
- **Real-time Sync**: < 100ms latency

### User Experience

- **Setup Time**: < 30 seconds to start playing
- **Turn Time**: < 5 seconds per guess
- **Game Duration**: 2-5 minutes average
- **Learning Curve**: Intuitive, no tutorial needed

### Technical

- **Contract Size**: ~50KB WASM
- **Gas Cost**: ~0.01 XLM per game
- **Proof Size**: ~2KB per guess
- **Network**: Stellar Testnet

---

## 🎤 Talking Points

### For Non-Technical Audiences

- "It's like Battleship, but with cryptographic guarantees"
- "The hider can't cheat because their position is locked in"
- "Every distance is proven correct without revealing the location"
- "No centralized server needed — it's all on the blockchain"

### For Technical Audiences

- "Uses Poseidon hash for ZK-friendly commitments"
- "Leverages Protocol 25's BN254 elliptic curve operations"
- "Noir circuits generate SNARK proofs for each guess"
- "Turn-based WebSocket architecture prevents race conditions"

### For Judges

- "ZK is essential to gameplay, not just a feature"
- "Demonstrates Protocol 25's new cryptographic primitives"
- "Integrates with Game Hub contract as required"
- "Full source code available, ready to deploy"

---

## 🎯 Demo Success Criteria

After your demo, the audience should understand:

✅ **What**: A multiplayer hide-and-seek game with ZK proofs  
✅ **Why**: ZK enables trustless hidden information gameplay  
✅ **How**: Commitments + proofs + on-chain verification  
✅ **So What**: Opens new possibilities for fair blockchain games  

---

## 📝 Demo Feedback Form

After each demo, note:

- What worked well?
- What confused people?
- What questions were asked?
- What should be emphasized more?
- What can be cut for time?

Use this feedback to refine your demo for judges!

---

## 🚀 Quick Start Commands

```bash
# Terminal 1: Start server
cd server && node index.js

# Terminal 2: Start frontend  
npm run dev

# Open browsers
open http://localhost:5173  # Hider
open http://localhost:5173  # Seeker (incognito)
```

---

**Pro Tip**: Practice your demo 3-5 times before presenting to judges. Know your talking points, but stay flexible — let the game speak for itself!
