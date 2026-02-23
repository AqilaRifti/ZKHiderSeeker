# Quick Start Guide - ZK Hide & Seek

## 🚀 Deploy in 5 Minutes

### Step 1: Fund Your Account (1 min)

Get your deployer address:
```bash
soroban keys address deployer
```

Fund it at: https://laboratory.stellar.org/#account-creator?network=test

Or use Friendbot:
```bash
curl "https://friendbot.stellar.org?addr=$(soroban keys address deployer)"
```

### Step 2: Deploy Contract (2 min)

```bash
soroban contract deploy \
  --wasm contracts/target/wasm32-unknown-unknown/release/zk_hide_seek_contract.wasm \
  --source deployer \
  --network testnet
```

Copy the returned contract ID!

### Step 3: Configure .env (30 sec)

Edit `.env` and add your contract ID:
```env
VITE_CONTRACT_ADDRESS=YOUR_CONTRACT_ID_HERE
```

### Step 4: Test Locally (1 min)

```bash
npm run dev
```

Visit http://localhost:5173

### Step 5: Deploy Frontend (30 sec)

```bash
# Option A: Vercel
vercel --prod

# Option B: Netlify
netlify deploy --prod --dir=dist

# Option C: Manual
# Upload the 'dist' folder to any static host
```

## ✅ Done!

Your ZK Hide & Seek game is now live on Stellar testnet!

## 🎮 Test the Game

1. Open your deployed URL
2. Click "Connect Wallet"
3. Create a new game
4. Pick a hiding spot
5. Share the Game ID with a friend
6. Have them join and try to find you!

## 🐛 Troubleshooting

**Contract deploy fails?**
- Make sure account is funded
- Check you have XLM balance

**Frontend can't connect?**
- Verify .env has correct contract address
- Restart dev server after .env changes

**Wallet won't connect?**
- Use Freighter wallet for Stellar
- Make sure you're on testnet

## 📚 More Info

- Full deployment guide: [DEPLOYMENT.md](./DEPLOYMENT.md)
- Project README: [README.md](./README.md)
- Stellar Docs: https://soroban.stellar.org
