#!/bin/bash

# Railway startup script
echo "🚂 Starting ZK Hide & Seek WebSocket Server..."
echo "📡 Contract: $VITE_CONTRACT_ADDRESS"
echo "🌐 Port: $PORT"

# Start the server
node index.js
