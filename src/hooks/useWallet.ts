import { useState, useEffect } from 'react';

declare global {
    interface Window {
        freighter?: any;
        freighterApi?: any;
        stellar?: any;
    }
}

export function useWallet() {
    const [isInstalled, setIsInstalled] = useState(false);
    const [isConnected, setIsConnected] = useState(false);
    const [publicKey, setPublicKey] = useState<string | null>(null);
    const [isLoading, setIsLoading] = useState(false);
    const [error, setError] = useState<string | null>(null);

    // Helper to get any available Stellar wallet API
    const getWalletApi = () => {
        console.log('Checking for wallet APIs...');
        console.log('window.freighter:', window.freighter);
        console.log('window.freighterApi:', window.freighterApi);
        console.log('window.stellar:', window.stellar);
        console.log('All window keys containing "freighter":',
            Object.keys(window).filter(k => k.toLowerCase().includes('freighter'))
        );

        // Check for Freighter (this is the correct one!)
        if (window.freighter) {
            console.log('✅ Found window.freighter');
            return window.freighter;
        }

        // Fallback to freighterApi
        if (window.freighterApi) {
            console.log('✅ Found window.freighterApi');
            return window.freighterApi;
        }

        // Check for generic Stellar API
        if (window.stellar) {
            console.log('✅ Found window.stellar');
            return window.stellar;
        }

        console.log('❌ No wallet API found');
        return null;
    };

    useEffect(() => {
        // Check for cached manual wallet first
        const cachedWallet = localStorage.getItem('manual_wallet_address');
        if (cachedWallet) {
            console.log('📦 Found cached wallet address:', cachedWallet);
            setPublicKey(cachedWallet);
            setIsConnected(true);
            setIsInstalled(true);
            return; // Skip Freighter detection if we have a cached manual wallet
        }

        // Check if any Stellar wallet is installed with multiple retries
        let retryCount = 0;
        const maxRetries = 10;

        const checkWallet = async () => {
            console.log(`🔍 Wallet check attempt ${retryCount + 1}/${maxRetries}`);
            const api = getWalletApi();

            if (api) {
                console.log('🎉 Wallet API detected:', api);
                setIsInstalled(true);

                try {
                    // Try to check if already connected
                    if (api.isConnected) {
                        const connected = await api.isConnected();
                        console.log('Connection status:', connected);

                        if (connected && api.getPublicKey) {
                            const key = await api.getPublicKey();
                            console.log('✅ Auto-connected with public key:', key);
                            setPublicKey(key);
                            setIsConnected(true);
                        }
                    }
                } catch (err) {
                    console.error('Error checking wallet connection:', err);
                }
            } else if (retryCount < maxRetries) {
                // Retry after delay
                retryCount++;
                setTimeout(checkWallet, 500);
            } else {
                console.error('❌ Failed to detect wallet after', maxRetries, 'attempts');
                console.log('💡 Please make sure Freighter extension is installed and enabled');
            }
        };

        // Initial check with small delay
        setTimeout(checkWallet, 500);
    }, []);

    const connect = async () => {
        const api = getWalletApi();

        if (!api) {
            const errorMsg = 'No Stellar wallet detected. Please install Freighter from freighter.app';
            setError(errorMsg);
            console.error('❌', errorMsg);
            return;
        }

        setIsLoading(true);
        setError(null);

        try {
            console.log('🔗 Attempting to connect wallet...');

            // Try to get public key (this will prompt the wallet)
            if (!api.getPublicKey) {
                throw new Error('Wallet does not support getPublicKey');
            }

            const key = await api.getPublicKey();
            console.log('✅ Connected with public key:', key);

            setPublicKey(key);
            setIsConnected(true);
        } catch (err: any) {
            console.error('❌ Connection error:', err);
            setError(err.message || 'Failed to connect wallet');
        } finally {
            setIsLoading(false);
        }
    };

    const disconnect = () => {
        // Clear cached manual wallet
        localStorage.removeItem('manual_wallet_address');

        setPublicKey(null);
        setIsConnected(false);
        console.log('👋 Disconnected wallet');
    };

    const connectManually = (address: string) => {
        console.log('📝 Connecting manually with address:', address);

        // Basic validation for Stellar address
        if (!address || address.length !== 56 || !address.startsWith('G')) {
            setError('Invalid Stellar address. Must start with G and be 56 characters.');
            return false;
        }

        // Save to localStorage
        localStorage.setItem('manual_wallet_address', address);
        console.log('💾 Saved wallet address to cache');

        setPublicKey(address);
        setIsConnected(true);
        setIsInstalled(true); // Mark as installed so UI shows connected state
        setError(null);
        console.log('✅ Manually connected with address:', address);
        return true;
    };

    const signTransaction = async (xdr: string): Promise<string> => {
        const api = getWalletApi();

        if (!api) {
            throw new Error('No wallet detected');
        }

        if (!isConnected) {
            throw new Error('Wallet not connected');
        }

        if (!api.signTransaction) {
            throw new Error('Wallet does not support transaction signing');
        }

        try {
            console.log('✍️ Signing transaction...');

            const result = await api.signTransaction(xdr, {
                network: 'TESTNET',
                networkPassphrase: 'Test SDF Network ; September 2015'
            });

            console.log('✅ Transaction signed');

            // Handle different return formats
            return result.signedTxXdr || result;
        } catch (err: any) {
            console.error('❌ Transaction signing error:', err);
            throw new Error(err.message || 'Failed to sign transaction');
        }
    };

    return {
        isInstalled,
        isConnected,
        publicKey,
        isLoading,
        error,
        connect,
        connectManually,
        disconnect,
        signTransaction
    };
}
