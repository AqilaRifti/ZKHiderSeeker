# ZK Hide & Seek - Video Demo Script

**Duration**: 2-3 minutes  
**Target Audience**: Hackathon judges and ZK gaming enthusiasts

---

## 🎬 Scene 1: Hook (0:00 - 0:20)

**[Screen: Game title animation]**

**Voiceover**:
> "What if you could play hide and seek on the blockchain, where the hider's location is cryptographically hidden, yet every guess is provably fair? Welcome to ZK Hide & Seek — a game where zero-knowledge proofs aren't just a feature, they're the core mechanic."

**[Screen: Quick gameplay montage - 5 seconds of action]**

---

## 🎬 Scene 2: The Problem (0:20 - 0:45)

**[Screen: Split screen showing traditional vs ZK approach]**

**Voiceover**:
> "Traditional hidden-information games have a trust problem. Either you need a centralized server that knows everyone's secrets, or you have to trust your opponent not to cheat. Neither is ideal for blockchain gaming."

**[Screen: Show diagram of centralized server with X mark]**

> "ZK Hide & Seek solves this with cryptographic commitments and zero-knowledge proofs. The hider commits to a location using a Poseidon hash — it's locked in, but completely hidden."

**[Screen: Show commitment formula: Poseidon(row, col, salt)]**

---

## 🎬 Scene 3: Live Gameplay Demo (0:45 - 1:45)

**[Screen: Split screen - Hider on left, Seeker on right]**

**Voiceover**:
> "Let me show you how it works. I'm the hider, and I'll choose a secret location on this 10x10 grid."

**[Action: Click a cell to hide]**

> "My position is now committed to the Stellar blockchain. The commitment is public, but my actual location is cryptographically hidden."

**[Screen: Show transaction on Stellar Expert]**

> "Now the seeker joins the game using the Game ID."

**[Action: Switch to seeker browser, join game]**

> "The seeker makes guesses by clicking cells. Watch what happens..."

**[Action: Make a guess]**

> "The seeker gets a distance — in this case, 7 cells away. But here's the magic: this distance is calculated by me, the hider, and proven with a zero-knowledge proof."

**[Screen: Show ZK proof verification on-chain]**

> "The smart contract verifies the proof using Stellar's Protocol 25 cryptographic primitives — BN254 elliptic curves and Poseidon hashing. The seeker knows the distance is correct, but my location stays hidden."

**[Action: Make several more guesses, showing distances getting smaller]**

> "As the seeker gets closer, the distances decrease. Let's see if they can find me..."

**[Action: Final guess finds the hider]**

> "Found! The game resolves on-chain, and the winner is verified."

**[Screen: Show win screen with turn count]**

---

## 🎬 Scene 4: Technical Architecture (1:45 - 2:20)

**[Screen: Architecture diagram]**

**Voiceover**:
> "Under the hood, ZK Hide & Seek uses three key components:"

**[Screen: Highlight each component as mentioned]**

> "First, a Soroban smart contract on Stellar Testnet that manages game state and verifies ZK proofs using Protocol 25's new cryptographic primitives."

> "Second, a Noir circuit that generates zero-knowledge proofs. For each guess, the hider proves they know a location that matches their commitment and produces the claimed distance — without revealing the location itself."

> "Third, a real-time WebSocket server that coordinates turn-based gameplay between players. The seeker sends a guess request, the hider calculates the distance and generates a proof, and the contract verifies everything on-chain."

**[Screen: Show code snippets of each component]**

---

## 🎬 Scene 5: Why It Matters (2:20 - 2:45)

**[Screen: Benefits list with animations]**

**Voiceover**:
> "This architecture enables three critical properties:"

> "One: Trustless gameplay. No centralized server, no need to trust your opponent."

> "Two: Provable fairness. Every distance calculation is verified on-chain with cryptographic guarantees."

> "Three: True privacy. The hider's location remains hidden until found, protected by zero-knowledge proofs."

**[Screen: Show game hub integration]**

> "The game integrates with Stellar's Game Hub contract, calling start_game and end_game to track all matches on-chain."

---

## 🎬 Scene 6: Call to Action (2:45 - 3:00)

**[Screen: GitHub repo and demo link]**

**Voiceover**:
> "ZK Hide & Seek demonstrates how zero-knowledge proofs can power real gameplay mechanics, not just secure transactions. The full source code is open source on GitHub, and you can play it live on Stellar Testnet right now."

**[Screen: Game title with tagline]**

> "ZK Hide & Seek — where cryptography meets gameplay."

**[Screen: Fade to black with contact info]**

---

## 📋 Production Notes

### Visual Elements Needed

1. **Title Animation**: Clean, modern intro with game logo
2. **Gameplay Footage**: 
   - Split-screen recording of two browsers
   - Clear cell clicks and distance reveals
   - Win screen capture
3. **Architecture Diagrams**:
   - System architecture overview
   - ZK proof flow diagram
   - Turn-based message sequence
4. **Code Snippets**:
   - Smart contract key functions
   - Noir circuit main function
   - WebSocket message handling
5. **Blockchain Explorer**:
   - Transaction on Stellar Expert
   - Contract interaction details
   - Game Hub integration

### Audio

- **Voiceover**: Clear, enthusiastic but professional
- **Background Music**: Subtle, tech-focused, non-distracting
- **Sound Effects**: 
  - Cell click sounds
  - Distance reveal "ping"
  - Win/lose jingles

### Pacing

- Keep energy high but not rushed
- Pause briefly after key technical points
- Show, don't just tell — let the gameplay speak
- End with clear call to action

### Technical Setup

- **Screen Recording**: 1920x1080, 60fps
- **Browser Windows**: Side by side for multiplayer demo
- **Console**: Show ZK proof verification logs
- **Network Tab**: Show WebSocket messages (optional)

### Key Messages to Emphasize

1. ZK is a **gameplay primitive**, not just security
2. **Trustless** by design — no centralized server needed
3. **Protocol 25** enables efficient on-chain verification
4. **Real-time multiplayer** with cryptographic guarantees
5. **Open source** and ready to play

---

## 🎯 Success Criteria

The video should make judges understand:

✅ What problem ZK solves in this game  
✅ How the ZK proof system works  
✅ Why this couldn't work without ZK  
✅ How it integrates with Stellar blockchain  
✅ That it's a working, playable game  

---

**Remember**: Show the game working first, then explain the tech. Judges need to see it's real and playable before diving into cryptography!
