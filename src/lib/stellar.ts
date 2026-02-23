// Stellar/Soroban Integration for ZK Hide & Seek

// Contract configuration from environment
const CONTRACT_ADDRESS = import.meta.env.VITE_CONTRACT_ADDRESS || '';
const NETWORK = import.meta.env.VITE_STELLAR_NETWORK || 'testnet';
const RPC_URL = import.meta.env.VITE_RPC_URL || 'https://soroban-testnet.stellar.org';

// Freighter wallet detection
export const isFreighterInstalled = (): boolean => {
    return typeof window !== 'undefined' && 'freighter' in window;
};

// Get Freighter API
const getFreighter = () => {
    if (!isFreighterInstalled()) {
        throw new Error('Freighter wallet not installed');
    }
    return (window as any).freighter;
};

// Connect wallet
export const connectWallet = async (): Promise<string> => {
    const freighter = getFreighter();

    try {
        const publicKey = await freighter.getPublicKey();
        const network = await freighter.getNetwork();

        if (network !== NETWORK) {
            throw new Error(`Please switch Freighter to ${NETWORK} network`);
        }

        return publicKey;
    } catch (error) {
        console.error('Failed to connect wallet:', error);
        throw error;
    }
};

// Check if wallet is connected
export const isWalletConnected = async (): Promise<boolean> => {
    if (!isFreighterInstalled()) return false;

    try {
        const freighter = getFreighter();
        const publicKey = await freighter.getPublicKey();
        return !!publicKey;
    } catch {
        return false;
    }
};

// Get current wallet address
export const getWalletAddress = async (): Promise<string | null> => {
    if (!isFreighterInstalled()) return null;

    try {
        const freighter = getFreighter();
        return await freighter.getPublicKey();
    } catch {
        return null;
    }
};

// Contract interaction helpers
export interface ContractCallParams {
    method: string;
    args: any[];
    publicKey: string;
}

// Call contract method (read-only)
export const callContract = async (params: ContractCallParams): Promise<any> => {
    const { method, args, publicKey } = params;

    try {
        const response = await fetch(`${RPC_URL}/soroban/rpc`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
            },
            body: JSON.stringify({
                jsonrpc: '2.0',
                id: 1,
                method: 'simulateTransaction',
                params: {
                    transaction: {
                        source: publicKey,
                        operations: [{
                            type: 'invokeHostFunction',
                            function: {
                                type: 'invokeContract',
                                contractAddress: CONTRACT_ADDRESS,
                                functionName: method,
                                args: args,
                            },
                        }],
                    },
                },
            }),
        });

        const data = await response.json();
        return data.result;
    } catch (error) {
        console.error('Contract call failed:', error);
        throw error;
    }
};

// Send transaction (write operation)
export const sendTransaction = async (params: ContractCallParams): Promise<any> => {
    const { method, args, publicKey } = params;
    const freighter = getFreighter();

    try {
        // Build transaction XDR
        const xdr = await buildTransactionXDR(method, args, publicKey);

        // Sign with Freighter
        const signedXDR = await freighter.signTransaction(xdr, {
            network: NETWORK,
            networkPassphrase: NETWORK === 'testnet'
                ? 'Test SDF Network ; September 2015'
                : 'Public Global Stellar Network ; September 2015',
        });

        // Submit transaction
        const response = await fetch(`${RPC_URL}/soroban/rpc`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
            },
            body: JSON.stringify({
                jsonrpc: '2.0',
                id: 1,
                method: 'sendTransaction',
                params: {
                    transaction: signedXDR,
                },
            }),
        });

        const data = await response.json();
        return data.result;
    } catch (error) {
        console.error('Transaction failed:', error);
        throw error;
    }
};

// Build transaction XDR (simplified - would use stellar-sdk in production)
const buildTransactionXDR = async (
    _method: string,
    _args: any[],
    _publicKey: string
): Promise<string> => {
    // This is a simplified version
    // In production, use @stellar/stellar-sdk to build proper XDR
    throw new Error('Transaction building requires @stellar/stellar-sdk');
};

// Game-specific contract calls
export const createGameOnChain = async (
    hiderAddress: string,
    gridSize: number,
    maxTurns: number
): Promise<number> => {
    try {
        const result = await sendTransaction({
            method: 'create_game',
            args: [
                { address: hiderAddress },
                { u32: gridSize },
                { u32: maxTurns },
            ],
            publicKey: hiderAddress,
        });

        return result.gameId;
    } catch (error) {
        console.error('Failed to create game:', error);
        throw error;
    }
};

export const commitLocationOnChain = async (
    gameId: number,
    hiderAddress: string,
    commitment: string
): Promise<void> => {
    try {
        await sendTransaction({
            method: 'commit_location',
            args: [
                { u64: gameId },
                { address: hiderAddress },
                { bytes: commitment },
            ],
            publicKey: hiderAddress,
        });
    } catch (error) {
        console.error('Failed to commit location:', error);
        throw error;
    }
};

export const joinGameOnChain = async (
    gameId: number,
    seekerAddress: string
): Promise<void> => {
    try {
        await sendTransaction({
            method: 'join_game',
            args: [
                { u64: gameId },
                { address: seekerAddress },
            ],
            publicKey: seekerAddress,
        });
    } catch (error) {
        console.error('Failed to join game:', error);
        throw error;
    }
};

export const makeGuessOnChain = async (
    gameId: number,
    seekerAddress: string,
    row: number,
    col: number,
    proof: string,
    distance: number
): Promise<number> => {
    try {
        const result = await sendTransaction({
            method: 'make_guess',
            args: [
                { u64: gameId },
                { address: seekerAddress },
                { u32: row },
                { u32: col },
                { bytes: proof },
                { u32: distance },
            ],
            publicKey: seekerAddress,
        });

        return result.distance;
    } catch (error) {
        console.error('Failed to make guess:', error);
        throw error;
    }
};

export const getGameFromChain = async (
    gameId: number,
    publicKey: string
): Promise<any> => {
    try {
        const result = await callContract({
            method: 'get_game',
            args: [{ u64: gameId }],
            publicKey,
        });

        return result;
    } catch (error) {
        console.error('Failed to get game:', error);
        throw error;
    }
};

// Export contract address for reference
export { CONTRACT_ADDRESS, NETWORK, RPC_URL };
