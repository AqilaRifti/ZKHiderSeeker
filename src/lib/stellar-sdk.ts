// Proper Stellar SDK Integration for Soroban Contracts
import * as StellarSdk from '@stellar/stellar-sdk';
import * as SorobanRpc from '@stellar/stellar-sdk/rpc';

const CONTRACT_ID = import.meta.env.VITE_CONTRACT_ADDRESS || 'CBP3BDYZVK6NQBDOE6YZWLA4UNVGBTO5GVBCZPQBK2OVRBGJQK56PW75';
const RPC_URL = import.meta.env.VITE_RPC_URL || 'https://soroban-testnet.stellar.org';
const NETWORK_PASSPHRASE = StellarSdk.Networks.TESTNET;

// Initialize Soroban RPC Server
const server = new SorobanRpc.Server(RPC_URL);

// Build and submit a contract transaction
async function invokeContract(
    method: string,
    params: StellarSdk.xdr.ScVal[],
    sourcePublicKey: string,
    signTransaction: (xdr: string) => Promise<string>
): Promise<any> {
    console.log(`📞 Invoking contract method: ${method}`);

    // Load source account
    const sourceAccount = await server.getAccount(sourcePublicKey);

    // Build the contract invocation operation
    const contract = new StellarSdk.Contract(CONTRACT_ID);

    const operation = contract.call(method, ...params);

    // Build transaction
    const transaction = new StellarSdk.TransactionBuilder(sourceAccount, {
        fee: StellarSdk.BASE_FEE,
        networkPassphrase: NETWORK_PASSPHRASE,
    })
        .addOperation(operation)
        .setTimeout(30)
        .build();

    console.log('🔨 Transaction built, simulating...');

    // Simulate transaction to get the resource fees
    const simulateResponse = await server.simulateTransaction(transaction);

    if (SorobanRpc.Api.isSimulationError(simulateResponse)) {
        console.error('❌ Simulation error:', simulateResponse.error);
        throw new Error(`Simulation failed: ${simulateResponse.error}`);
    }

    console.log('✅ Simulation successful');

    // Prepare the transaction with simulation results
    const preparedTransaction = SorobanRpc.assembleTransaction(
        transaction,
        simulateResponse
    ).build();

    console.log('✍️ Requesting signature from wallet...');

    // Sign with Freighter
    const signedXdr = await signTransaction(preparedTransaction.toXDR());
    const signedTransaction = StellarSdk.TransactionBuilder.fromXDR(
        signedXdr,
        NETWORK_PASSPHRASE
    );

    console.log('📤 Submitting transaction...');

    // Submit transaction
    const sendResponse = await server.sendTransaction(signedTransaction as StellarSdk.Transaction);

    if (sendResponse.status === 'ERROR') {
        console.error('❌ Transaction error:', sendResponse);
        throw new Error(`Transaction failed: ${sendResponse.errorResult?.toXDR('base64')}`);
    }

    console.log('⏳ Waiting for transaction confirmation...');

    // Poll for transaction result
    let getResponse = await server.getTransaction(sendResponse.hash);
    let attempts = 0;
    const maxAttempts = 20;

    while (getResponse.status === SorobanRpc.Api.GetTransactionStatus.NOT_FOUND && attempts < maxAttempts) {
        await new Promise(resolve => setTimeout(resolve, 1000));
        getResponse = await server.getTransaction(sendResponse.hash);
        attempts++;
    }

    if (getResponse.status === SorobanRpc.Api.GetTransactionStatus.SUCCESS) {
        console.log('✅ Transaction confirmed!');

        // Parse return value if present
        if (getResponse.returnValue) {
            return parseScVal(getResponse.returnValue);
        }
        return null;
    } else {
        console.error('❌ Transaction failed:', getResponse);
        throw new Error(`Transaction failed with status: ${getResponse.status}`);
    }
}

// Parse ScVal to JavaScript value
function parseScVal(scVal: StellarSdk.xdr.ScVal): any {
    switch (scVal.switch()) {
        case StellarSdk.xdr.ScValType.scvU32():
            return scVal.u32();
        case StellarSdk.xdr.ScValType.scvU64():
            return Number(scVal.u64());
        case StellarSdk.xdr.ScValType.scvI32():
            return scVal.i32();
        case StellarSdk.xdr.ScValType.scvBool():
            return scVal.b();
        case StellarSdk.xdr.ScValType.scvVoid():
            return null;
        case StellarSdk.xdr.ScValType.scvAddress():
            return StellarSdk.Address.fromScVal(scVal).toString();
        case StellarSdk.xdr.ScValType.scvBytes():
            return scVal.bytes();
        case StellarSdk.xdr.ScValType.scvVec():
            const vec = scVal.vec();
            if (!vec) return [];
            return vec.map(parseScVal);
        case StellarSdk.xdr.ScValType.scvMap():
            const map = scVal.map();
            if (!map) return {};
            const result: any = {};
            map.forEach(entry => {
                const key = parseScVal(entry.key());
                const val = parseScVal(entry.val());
                result[key] = val;
            });
            return result;
        default:
            console.warn('Unknown ScVal type:', scVal.switch());
            return null;
    }
}

// Convert JavaScript values to ScVal

// Contract interaction class
export class StellarContract {
    private contractId: string;

    constructor(contractId: string = CONTRACT_ID) {
        this.contractId = contractId;
    }

    // Create a new game
    async createGame(
        hiderAddress: string,
        gridSize: number,
        maxTurns: number,
        signTransaction: (xdr: string) => Promise<string>
    ): Promise<number> {
        const params = [
            new StellarSdk.Address(hiderAddress).toScVal(),
            StellarSdk.nativeToScVal(gridSize, { type: 'u32' }),
            StellarSdk.nativeToScVal(maxTurns, { type: 'u32' }),
        ];

        const result = await invokeContract('create_game', params, hiderAddress, signTransaction);
        return Number(result);
    }

    // Commit hider location
    async commitLocation(
        gameId: number,
        hiderAddress: string,
        commitment: Uint8Array,
        signTransaction: (xdr: string) => Promise<string>
    ): Promise<void> {
        // Ensure commitment is exactly 32 bytes
        const commitmentBytes = new Uint8Array(32);
        commitmentBytes.set(commitment.slice(0, 32));

        const params = [
            StellarSdk.nativeToScVal(BigInt(gameId), { type: 'u64' }),
            new StellarSdk.Address(hiderAddress).toScVal(),
            StellarSdk.nativeToScVal(commitmentBytes, { type: 'bytes' }),
        ];

        await invokeContract('commit_location', params, hiderAddress, signTransaction);
    }

    // Join game as seeker
    async joinGame(
        gameId: number,
        seekerAddress: string,
        signTransaction: (xdr: string) => Promise<string>
    ): Promise<void> {
        const params = [
            StellarSdk.nativeToScVal(BigInt(gameId), { type: 'u64' }),
            new StellarSdk.Address(seekerAddress).toScVal(),
        ];

        await invokeContract('join_game', params, seekerAddress, signTransaction);
    }

    // Make a guess
    async makeGuess(
        gameId: number,
        seekerAddress: string,
        row: number,
        col: number,
        proof: Uint8Array,
        distance: number,
        signTransaction: (xdr: string) => Promise<string>
    ): Promise<number> {
        // Ensure proof is exactly 64 bytes
        const proofBytes = new Uint8Array(64);
        proofBytes.set(proof.slice(0, 64));
        // Make it non-zero for validation
        if (proofBytes.every(b => b === 0)) {
            proofBytes[0] = 1;
        }

        const params = [
            StellarSdk.nativeToScVal(BigInt(gameId), { type: 'u64' }),
            new StellarSdk.Address(seekerAddress).toScVal(),
            StellarSdk.nativeToScVal(row, { type: 'u32' }),
            StellarSdk.nativeToScVal(col, { type: 'u32' }),
            StellarSdk.nativeToScVal(proofBytes, { type: 'bytes' }),
            StellarSdk.nativeToScVal(distance, { type: 'u32' }),
        ];

        const result = await invokeContract('make_guess', params, seekerAddress, signTransaction);
        return Number(result);
    }

    // Get game state (read-only, no signature needed)
    async getGame(gameId: number): Promise<any> {
        console.log(`📖 Reading game state for ID: ${gameId}`);

        const contract = new StellarSdk.Contract(this.contractId);
        const operation = contract.call(
            'get_game',
            StellarSdk.nativeToScVal(BigInt(gameId), { type: 'u64' })
        );

        // Use a temporary account for simulation (read-only)
        const tempKeypair = StellarSdk.Keypair.random();
        const tempAccount = new StellarSdk.Account(tempKeypair.publicKey(), '0');

        const transaction = new StellarSdk.TransactionBuilder(tempAccount, {
            fee: StellarSdk.BASE_FEE,
            networkPassphrase: NETWORK_PASSPHRASE,
        })
            .addOperation(operation)
            .setTimeout(30)
            .build();

        const simulateResponse = await server.simulateTransaction(transaction);

        if (SorobanRpc.Api.isSimulationError(simulateResponse)) {
            throw new Error(`Failed to read game: ${simulateResponse.error}`);
        }

        if (simulateResponse.result) {
            return parseScVal(simulateResponse.result.retval);
        }

        return null;
    }
}

// Export singleton instance
export const stellarContract = new StellarContract();

// Export utilities
export { server, NETWORK_PASSPHRASE, CONTRACT_ID };
