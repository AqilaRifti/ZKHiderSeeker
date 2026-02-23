# ⚡ Quick Deploy Reference

Copy-paste commands and settings for fast deployment.

---

## 🚂 Railway (Backend)

### Deploy
1. Go to: https://railway.app/new
2. Select: Deploy from GitHub repo
3. Root Directory: `server`

### Environment Variables
```
PORT=8080
VITE_CONTRACT_ADDRESS=CBP3BDYZVK6NQBDOE6YZWLA4UNVGBTO5GVBCZPQBK2OVRBGJQK56PW75
VITE_RPC_URL=https://soroban-testnet.stellar.org
```

### Test
```bash
wscat -c wss://YOUR-APP.railway.app
{"type":"ping"}
```

---

## ▲ Vercel (Frontend)

### Deploy
1. Go to: https://vercel.com/new
2. Select: Import from GitHub
3. Framework: Vite
4. Build: `npm run build`
5. Output: `dist`

### Environment Variables
```
VITE_CONTRACT_ADDRESS=CBP3BDYZVK6NQBDOE6YZWLA4UNVGBTO5GVBCZPQBK2OVRBGJQK56PW75
VITE_RPC_URL=https://soroban-testnet.stellar.org
VITE_NETWORK_PASSPHRASE=Test SDF Network ; September 2015
VITE_WS_URL=wss://YOUR-RAILWAY-APP.railway.app
```

---

## 🔗 URLs to Save

```
Railway:  wss://_________________.railway.app
Vercel:   https://_________________.vercel.app
GitHub:   https://github.com/_________________
Video:    https://youtube.com/_________________
Contract: CBP3BDYZVK6NQBDOE6YZWLA4UNVGBTO5GVBCZPQBK2OVRBGJQK56PW75
```

---

## ✅ Quick Test

```bash
# 1. Test Railway
wscat -c wss://YOUR-APP.railway.app
{"type":"ping"}

# 2. Open Vercel URL in browser
# 3. Check console for: ✅ WebSocket connected
# 4. Create game
# 5. Join from another device
# 6. Make guess
# 7. Verify distance works
```

---

## 📤 Submit

```
Project: ZK Hide & Seek
GitHub: [Your repo URL]
Demo: [Your Vercel URL]
Video: [Your video URL]
Contract: CBP3BDYZVK6NQBDOE6YZWLA4UNVGBTO5GVBCZPQBK2OVRBGJQK56PW75
```

---

**That's it! 🚀**
