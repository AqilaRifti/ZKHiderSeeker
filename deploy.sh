#!/bin/bash

# ZK Hide & Seek Deployment Script
set -e

echo "🚀 Starting ZK Hide & Seek Deployment..."

# Colors for output
GREEN='\033[0;32m'
BLUE='\033[0;34m'
YELLOW='\033[1;33m'
NC='\033[0m' # No Color

# Fix SSL certificate issue on macOS
export SSL_CERT_FILE=/usr/local/etc/ca-certificates/cert.pem
export SSL_CERT_DIR=/usr/local/etc/ca-certificates

# Fix SSL certificate issue on macOS
if [[ "$OSTYPE" == "darwin"* ]]; then
    export SSL_CERT_FILE=/etc/ssl/cert.pem
    export REQUESTS_CA_BUNDLE=/etc/ssl/cert.pem
    echo -e "${BLUE}🔐 Using macOS system certificates${NC}"
fi

# Check if soroban is installed
if ! command -v soroban &> /dev/null; then
    echo "❌ Soroban CLI not found. Installing..."
    cargo install --locked soroban-cli
fi

echo -e "${BLUE}📦 Step 1: Building Smart Contract${NC}"
cd contracts
cargo build --target wasm32-unknown-unknown --release
cd ..

echo -e "${GREEN}✅ Contract built successfully${NC}"

# Check if we have a Stellar identity
echo -e "${BLUE}🔑 Step 2: Setting up Stellar Identity${NC}"
if ! soroban keys ls | grep -q "deployer"; then
    echo "Creating new deployer identity..."
    soroban keys generate deployer --network testnet
else
    echo "Using existing deployer identity"
fi

# Get the deployer address
DEPLOYER_ADDRESS=$(soroban keys address deployer)
echo -e "${GREEN}Deployer address: ${DEPLOYER_ADDRESS}${NC}"

# Fund the account (testnet only)
echo -e "${BLUE}💰 Step 3: Funding Account${NC}"
echo "Visit: https://laboratory.stellar.org/#account-creator?network=test"
echo "Fund this address: ${DEPLOYER_ADDRESS}"
read -p "Press enter once account is funded..."

# Deploy the contract
echo -e "${BLUE}🚀 Step 4: Deploying Contract${NC}"
CONTRACT_ID=$(soroban contract deploy \
    --wasm contracts/target/wasm32-unknown-unknown/release/zk_hide_seek_contract.wasm \
    --source deployer \
    --network testnet)

echo -e "${GREEN}✅ Contract deployed!${NC}"
echo -e "${GREEN}Contract ID: ${CONTRACT_ID}${NC}"

# Create .env file
echo -e "${BLUE}📝 Step 5: Creating .env file${NC}"
cat > .env << EOF
VITE_STELLAR_NETWORK=testnet
VITE_RPC_URL=https://soroban-testnet.stellar.org
VITE_CONTRACT_ADDRESS=${CONTRACT_ID}
VITE_GAME_HUB_ADDRESS=CB4VZAT2U3UC6XFK3N23SKRF2NDCMP3QHJYMCHHFMZO7MRQO6DQ2EMYG
VITE_WALLET_NETWORK=testnet
EOF

echo -e "${GREEN}✅ .env file created${NC}"

# Build frontend
echo -e "${BLUE}🎨 Step 6: Building Frontend${NC}"
npm install
npm run build

echo -e "${GREEN}✅ Frontend built successfully${NC}"

echo ""
echo -e "${GREEN}🎉 Deployment Complete!${NC}"
echo ""
echo "Contract Address: ${CONTRACT_ID}"
echo "Deployer Address: ${DEPLOYER_ADDRESS}"
echo ""
echo "Next steps:"
echo "1. Run 'npm run dev' to start the development server"
echo "2. Or deploy the 'dist' folder to Vercel/Netlify"
echo ""
echo "To deploy frontend:"
echo "  - Vercel: vercel --prod"
echo "  - Netlify: netlify deploy --prod --dir=dist"
