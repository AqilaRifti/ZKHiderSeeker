// Main App Component - ZK Hide and Seek

import { useCallback, useEffect } from 'react';
import { MenuSection } from '@/sections/MenuSection';
import { HidingSection } from '@/sections/HidingSection';
import { GameSection } from '@/sections/GameSection';
import { useGameBlockchain } from '@/hooks/useGameBlockchain';
import { useWallet } from '@/hooks/useWallet';
import { Toaster } from '@/components/ui/sonner';
import { toast } from 'sonner';

function App() {
    const {
        gameState,
        useBlockchain,
        createGame,
        joinGame,
        commitHiderLocation,
        makeGuess,
        resetGame,
        getDistanceHint,
    } = useGameBlockchain();

    const {
        isInstalled,
        isConnected,
        publicKey,
        isLoading,
        error: walletError,
        connect,
        connectManually,
        disconnect,
    } = useWallet();

    // Show reconnection toast when wallet auto-connects
    useEffect(() => {
        if (isConnected && publicKey) {
            toast.info('Freighter wallet reconnected', {
                description: `${publicKey.substring(0, 8)}...${publicKey.substring(publicKey.length - 4)}`,
            });
        }
    }, [isConnected, publicKey]);

    // Notify when seeker joins (for hider)
    useEffect(() => {
        if (gameState.phase === 'seeking' &&
            gameState.seekerAddress &&
            gameState.hiderAddress === publicKey &&
            gameState.commitment) {
            toast.success('Seeker joined the game!', {
                description: 'The hunt begins...',
            });
        }
    }, [gameState.phase, gameState.seekerAddress, gameState.hiderAddress, gameState.commitment, publicKey]);

    // Connect wallet manually handler
    const handleConnectManually = useCallback((address: string): boolean => {
        const success = connectManually(address);
        if (success) {
            toast.success('Wallet connected manually!', {
                description: `${address.substring(0, 8)}...${address.substring(address.length - 4)}`,
            });
        }
        return success;
    }, [connectManually]);

    // Disconnect wallet handler
    const handleDisconnectWallet = useCallback(() => {
        disconnect();
        toast.info('Wallet disconnected', {
            description: 'You can reconnect anytime',
        });
    }, [disconnect]);
    const handleConnectWallet = useCallback(async (): Promise<string | null> => {
        if (isLoading) return null;

        if (!isInstalled) {
            toast.error('Freighter wallet not found', {
                description: 'Please install Freighter from freighter.app',
                action: {
                    label: 'Install',
                    onClick: () => window.open('https://freighter.app', '_blank'),
                },
            });
            return null;
        }

        try {
            await connect();

            // Wait a bit for publicKey to update
            await new Promise(resolve => setTimeout(resolve, 100));

            if (publicKey) {
                toast.success('Freighter wallet connected!', {
                    description: `${publicKey.substring(0, 8)}...${publicKey.substring(publicKey.length - 4)}`,
                });
                return publicKey;
            }

            return null;
        } catch (err: any) {
            toast.error('Failed to connect wallet', {
                description: err.message || walletError || 'Please try again',
            });
            return null;
        }
    }, [isInstalled, isLoading, connect, publicKey, walletError]);

    // Create game as hider
    const handleCreateGame = useCallback(async (gridSize: number, maxTurns: number) => {
        if (!publicKey) {
            toast.error('Please connect wallet first');
            return;
        }
        try {
            const gameId = await createGame(publicKey, gridSize, maxTurns);
            toast.success(useBlockchain ? 'Game created on blockchain!' : 'Game created locally!', {
                description: `ID: ${gameId}${useBlockchain ? ' (on Stellar testnet)' : ' (demo mode)'}`
            });
        } catch (error) {
            toast.error('Failed to create game');
        }
    }, [createGame, publicKey, useBlockchain]);

    // Join game as seeker
    const handleJoinGame = useCallback(async (gameId: string) => {
        if (!publicKey) {
            toast.error('Please connect wallet first');
            return;
        }
        try {
            await joinGame(gameId, publicKey);
            toast.success(useBlockchain ? 'Joined game on blockchain!' : 'Joined game!', {
                description: `ID: ${gameId}`
            });
        } catch (error) {
            toast.error('Failed to join game');
        }
    }, [joinGame, publicKey, useBlockchain]);

    // Hider commits location
    const handleCommitLocation = useCallback(async (row: number, col: number) => {
        try {
            const commitment = await commitHiderLocation(row, col);
            toast.success('Location committed!', {
                description: 'ZK commitment generated',
            });
            return commitment;
        } catch (error) {
            toast.error('Failed to commit location');
            throw error;
        }
    }, [commitHiderLocation]);

    // Seeker makes guess
    const handleMakeGuess = useCallback(async (row: number, col: number) => {
        try {
            const result = await makeGuess(row, col);

            if (result.isFound) {
                toast.success('🎉 Found!', {
                    description: `You found the hider in ${gameState.turnsTaken + 1} turns!`,
                });
            } else {
                const hint = getDistanceHint(result.distance);
                toast.info(`${hint}`, {
                    description: `Distance: ${result.distance} cells`,
                });
            }

            return result;
        } catch (error) {
            toast.error('Failed to make guess');
            throw error;
        }
    }, [makeGuess, gameState.turnsTaken, getDistanceHint]);

    // Reset game
    const handleReset = useCallback(() => {
        resetGame();
        toast.info('Game reset');
    }, [resetGame]);

    // Render appropriate section
    const renderSection = () => {
        switch (gameState.phase) {
            case 'menu':
                return (
                    <MenuSection
                        onCreateGame={handleCreateGame}
                        onJoinGame={handleJoinGame}
                        walletAddress={publicKey}
                        onConnectWallet={handleConnectWallet}
                        onConnectManually={handleConnectManually}
                        onDisconnectWallet={handleDisconnectWallet}
                    />
                );

            case 'hiding':
                return (
                    <HidingSection
                        gameId={gameState.gameId || ''}
                        gridSize={gameState.gridSize}
                        onCommitLocation={handleCommitLocation}
                        onCancel={handleReset}
                    />
                );

            case 'seeking':
            case 'found':
            case 'timeout':
                return (
                    <GameSection
                        gameId={gameState.gameId || ''}
                        gridSize={gameState.gridSize}
                        maxTurns={gameState.maxTurns}
                        turnsTaken={gameState.turnsTaken}
                        guesses={gameState.guesses}
                        hiderPosition={gameState.hiderPosition}
                        isHider={gameState.hiderAddress === publicKey}
                        isSeeker={gameState.seekerAddress === publicKey}
                        winner={gameState.winner}
                        onMakeGuess={handleMakeGuess}
                        onReset={handleReset}
                    />
                );

            default:
                return (
                    <MenuSection
                        onCreateGame={handleCreateGame}
                        onJoinGame={handleJoinGame}
                        walletAddress={publicKey}
                        onConnectWallet={handleConnectWallet}
                        onConnectManually={handleConnectManually}
                    />
                );
        }
    };

    return (
        <div className="min-h-screen bg-slate-950">
            {renderSection()}
            <Toaster
                position="top-right"
                toastOptions={{
                    style: {
                        background: '#1e293b',
                        border: '1px solid #334155',
                        color: '#fff',
                    },
                }}
            />
        </div>
    );
}

export default App;
