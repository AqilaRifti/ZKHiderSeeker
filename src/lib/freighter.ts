// Freighter Wallet Integration for ZK Hide & Seek
// Based on official Freighter API documentation

import {
    isConnected as checkFreighterInstalled,
    requestAccess,
    getAddress,
    getNetworkDetails,
    signTransaction as freighterSignTransaction,
} from '@stellar/freighter-api';

export interface FreighterNetwork {
    network: string;
    networkPassphrase: string;
    networkUrl?: string;
    sorobanRpcUrl?: string;
}

export interface WalletConnection {
    address: string;
    network: FreighterNetwork;
    isConnected: boolean;
}

// Check if Freighter is installed
export const isFreighterInstalled = async (): Promise<boolean> => {
    try {
        const result = await checkFreighterInstalled();
        return result.isConnected || false;
    } catch (error) {
        console.error('Error checking Freighter:', error);
        return false;
    }
};

// Connect to Freighter wallet
export const connectFreighter = async (): Promise<WalletConnection> => {
    try {
        // Check if Freighter is installed
        const installed = await isFreighterInstalled();
        if (!installed) {
            throw new Error('Freighter wallet is not installed. Please install it from https://freighter.app');
        }

        // Request access to user's public key
        const accessResult = await requestAccess();

        if (accessResult.error) {
            throw new Error(accessResult.error);
        }

        if (!accessResult.address) {
            throw new Error('Failed to get address from Freighter');
        }

        // Get network details
        const networkDetails = await getNetworkDetails();

        if (networkDetails.error) {
            throw new Error(networkDetails.error);
        }

        // Verify we're on testnet
        if (networkDetails.network !== 'TESTNET') {
            throw new Error('Please switch Freighter to TESTNET network. Go to Freighter Settings > Network > Select Testnet');
        }

        return {
            address: accessResult.address,
            network: {
                network: networkDetails.network,
                networkPassphrase: networkDetails.networkPassphrase,
                networkUrl: networkDetails.networkUrl,
                sorobanRpcUrl: networkDetails.sorobanRpcUrl,
            },
            isConnected: true,
        };
    } catch (error: any) {
        console.error('Freighter connection error:', error);
        throw new Error(error.message || 'Failed to connect to Freighter wallet');
    }
};

// Get current address (if already connected)
export const getCurrentAddress = async (): Promise<string | null> => {
    try {
        const result = await getAddress();

        if (result.error || !result.address) {
            return null;
        }

        return result.address;
    } catch (error) {
        console.error('Error getting address:', error);
        return null;
    }
};

// Get current network
export const getCurrentNetwork = async (): Promise<FreighterNetwork | null> => {
    try {
        const result = await getNetworkDetails();

        if (result.error) {
            return null;
        }

        return {
            network: result.network,
            networkPassphrase: result.networkPassphrase,
            networkUrl: result.networkUrl,
            sorobanRpcUrl: result.sorobanRpcUrl,
        };
    } catch (error) {
        console.error('Error getting network:', error);
        return null;
    }
};

// Sign transaction with Freighter
export const signTransaction = async (
    xdr: string,
    address?: string
): Promise<string> => {
    try {
        const result = await freighterSignTransaction(xdr, {
            networkPassphrase: 'Test SDF Network ; September 2015',
            address,
        });

        if (result.error) {
            throw new Error(result.error);
        }

        if (!result.signedTxXdr) {
            throw new Error('Failed to sign transaction');
        }

        return result.signedTxXdr;
    } catch (error: any) {
        console.error('Transaction signing error:', error);
        throw new Error(error.message || 'Failed to sign transaction');
    }
};

// Check if user is connected and on correct network
export const verifyConnection = async (): Promise<{
    isValid: boolean;
    error?: string;
}> => {
    try {
        const installed = await isFreighterInstalled();
        if (!installed) {
            return {
                isValid: false,
                error: 'Freighter not installed',
            };
        }

        const address = await getCurrentAddress();
        if (!address) {
            return {
                isValid: false,
                error: 'Not connected to Freighter',
            };
        }

        const network = await getCurrentNetwork();
        if (!network || network.network !== 'TESTNET') {
            return {
                isValid: false,
                error: 'Please switch to TESTNET network',
            };
        }

        return { isValid: true };
    } catch (error: any) {
        return {
            isValid: false,
            error: error.message || 'Connection verification failed',
        };
    }
};

// Export types
export type { WalletConnection as FreighterConnection };
