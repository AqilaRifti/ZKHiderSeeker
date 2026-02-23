// Simplified Soroban Contract Integration
// Uses direct RPC calls without heavy SDK dependencies

const CONTRACT_ID = import.meta.env.VITE_CONTRACT_ADDRESS || 'CBP3BDYZVK6NQBDOE6YZWLA4UNVGBTO5GVBCZPQBK2OVRBGJQK56PW75';
const RPC_URL = import.meta.env.VITE_RPC_URL || 'https://soroban-testnet.stellar.org';
const NETWORK_PASSPHRASE = 'Test SDF Network ; September 2015';

// Simple contract interaction using Soroban RPC
export class SorobanContract {
    private contractId: string;
    private rpcUrl: string;

    constructor(contractId: string = CONTRACT_ID, rpcUrl: string = RPC_URL) {
        this.contractId = contractId;
        this.rpcUrl = rpcUrl;
    }

    // Call contract method (simulation - read-only)
    async call(method: string, params: any[] = []): Promise<any> {
        try {
            const response = await fetch(this.rpcUrl, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify({
                    jsonrpc: '2.0',
                    id: Date.now(),
                    method: 'simulateTransaction',
                    params: {
                        transaction: this.buildInvokeTransaction(method, params),
                    },
                }),
            });

            const data = await response.json();

            if (data.error) {
                throw new Error(data.error.message || 'Contract call failed');
            }

            return this.parseResult(data.result);
        } catch (error) {
            console.error(`Contract call ${method} failed:`, error);
            throw error;
        }
    }

    // Build invoke transaction (simplified)
    private buildInvokeTransaction(method: string, params: any[]): any {
        return {
            contractId: this.contractId,
            function: method,
            args: params,
        };
    }

    // Parse result from RPC response
    private parseResult(result: any): any {
        if (!result) return null;

        // Handle different result types
        if (result.value) {
            return result.value;
        }

        return result;
    }

    // Game-specific methods
    async createGame(hiderAddress: string, gridSize: number, maxTurns: number): Promise<number> {
        const result = await this.call('create_game', [
            { address: hiderAddress },
            { u32: gridSize },
            { u32: maxTurns },
        ]);

        return parseInt(result);
    }

    async getGame(gameId: number): Promise<any> {
        return await this.call('get_game', [{ u64: gameId }]);
    }

    async commitLocation(gameId: number, hiderAddress: string, commitment: Uint8Array): Promise<void> {
        await this.call('commit_location', [
            { u64: gameId },
            { address: hiderAddress },
            { bytes: Array.from(commitment) },
        ]);
    }

    async joinGame(gameId: number, seekerAddress: string): Promise<void> {
        await this.call('join_game', [
            { u64: gameId },
            { address: seekerAddress },
        ]);
    }

    async makeGuess(
        gameId: number,
        seekerAddress: string,
        row: number,
        col: number,
        proof: Uint8Array,
        distance: number
    ): Promise<number> {
        const result = await this.call('make_guess', [
            { u64: gameId },
            { address: seekerAddress },
            { u32: row },
            { u32: col },
            { bytes: Array.from(proof) },
            { u32: distance },
        ]);

        return parseInt(result);
    }
}

// Export singleton instance
export const sorobanContract = new SorobanContract();

// Freighter wallet integration
export const connectFreighterWallet = async (): Promise<string> => {
    if (typeof window === 'undefined' || !('freighter' in window)) {
        throw new Error('Freighter wallet not installed. Please install from https://freighter.app');
    }

    const freighter = (window as any).freighter;

    try {
        const publicKey = await freighter.getPublicKey();
        const network = await freighter.getNetwork();

        if (network !== 'TESTNET') {
            throw new Error('Please switch Freighter to TESTNET network');
        }

        return publicKey;
    } catch (error: any) {
        if (error.message?.includes('User declined')) {
            throw new Error('Wallet connection rejected');
        }
        throw error;
    }
};

export const isFreighterInstalled = (): boolean => {
    return typeof window !== 'undefined' && 'freighter' in window;
};

export const getFreighterPublicKey = async (): Promise<string | null> => {
    if (!isFreighterInstalled()) return null;

    try {
        const freighter = (window as any).freighter;
        return await freighter.getPublicKey();
    } catch {
        return null;
    }
};

// Mock wallet for testing (when Freighter not available)
export const generateMockWallet = (): string => {
    // Generate a mock Stellar address for testing
    const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ234567';
    let address = 'G';
    for (let i = 0; i < 55; i++) {
        address += chars[Math.floor(Math.random() * chars.length)];
    }
    return address;
};

export { CONTRACT_ID, RPC_URL, NETWORK_PASSPHRASE };
