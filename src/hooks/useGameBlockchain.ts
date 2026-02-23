// ZK Hide and Seek Game Hook - Blockchain Connected Version

import { useState, useCallback, useEffect, useRef } from 'react';
import type { GameState, Guess } from '@/types/game';
import {
    generateSalt,
    commitLocation,
    calculateDistance,
    getDistanceColor,
    getDistanceHint,
    createGrid,
} from '@/types/game';
import { stellarContract } from '@/lib/stellar-sdk';
import { useWallet } from '@/hooks/useWallet';
import { useGameSync } from '@/hooks/useGameSync';

export function useGameBlockchain() {
    const { signTransaction, publicKey } = useWallet();

    const [gameState, setGameState] = useState<GameState>({
        gameId: null,
        phase: 'menu',
        hiderAddress: null,
        seekerAddress: null,
        gridSize: 10,
        maxTurns: 20,
        turnsTaken: 0,
        hiderPosition: null,
        commitment: null,
        guesses: [],
        winner: null,
        startTime: null,
    });

    const [hiderSalt, setHiderSalt] = useState<bigint | null>(null);
    const [grid, setGrid] = useState<(number | null)[][]>(createGrid(10));
    const [useBlockchain, setUseBlockchain] = useState(true);

    // Ref to store pushStateUpdate function
    const pushStateUpdateRef = useRef<((state: any) => void) | null>(null);

    // WebSocket sync for real-time updates - TURN-BASED SYSTEM
    const handleGameUpdate = useCallback((message: any) => {
        console.log('📥 Message received:', { type: message.type });

        // HIDER'S TURN: Receives guess request, calculates distance, sends response
        if (message.type === 'guess_request') {
            setGameState(prev => {
                const isHider = prev.hiderAddress === publicKey;

                if (!isHider || !prev.hiderPosition) {
                    return prev; // Not hider or position not set
                }

                const { row, col } = message.guess;

                // Calculate distance
                const distance = calculateDistance(prev.hiderPosition, { row, col });
                const isFound = distance === 0;

                // Create updated guess with distance
                const updatedGuess = {
                    row,
                    col,
                    distance,
                    timestamp: Date.now(),
                };

                // Check win/lose conditions
                const newGuesses = [...prev.guesses, updatedGuess];
                const turnsUsed = newGuesses.length;
                const maxTurnsReached = turnsUsed >= prev.maxTurns;

                let newPhase = prev.phase;
                let newWinner = prev.winner;

                if (isFound) {
                    newPhase = 'found';
                    newWinner = 'seeker';
                    console.log('🎉 SEEKER WINS!');
                } else if (maxTurnsReached) {
                    newPhase = 'timeout';
                    newWinner = 'hider';
                    console.log('⏰ HIDER WINS!');
                }

                // Update hider's grid
                setGrid(prevGrid => {
                    const newGrid = prevGrid.map(row => [...row]);
                    newGrid[row][col] = distance;
                    return newGrid;
                });

                // Send response back to seeker
                if (pushStateUpdateRef.current) {
                    pushStateUpdateRef.current({
                        type: 'guess_response',
                        guess: updatedGuess,
                        phase: newPhase,
                        winner: newWinner,
                        turns_taken: turnsUsed,
                        hider: prev.hiderAddress,
                        seeker: prev.seekerAddress,
                        grid_size: prev.gridSize,
                        max_turns: prev.maxTurns,
                        guesses: newGuesses,
                    });
                }

                return {
                    ...prev,
                    guesses: newGuesses,
                    turnsTaken: turnsUsed,
                    phase: newPhase,
                    winner: newWinner,
                };
            });
        }

        // SEEKER'S TURN: Receives response from hider with distance
        if (message.type === 'guess_response') {
            setGameState(prev => {
                const isSeeker = prev.seekerAddress === publicKey;

                if (!isSeeker) {
                    return prev; // Not seeker
                }

                const { guess, phase, winner, turns_taken, guesses } = message;

                console.log('✅ Seeker received response:', {
                    distance: guess.distance,
                    turns_taken,
                    prevTurnsTaken: prev.turnsTaken,
                    phase,
                    winner
                });

                // Update seeker's grid
                setGrid(prevGrid => {
                    const newGrid = prevGrid.map(row => [...row]);
                    newGrid[guess.row][guess.col] = guess.distance;
                    return newGrid;
                });

                // Use the turn count from message if available, otherwise keep current
                const finalTurnsTaken = turns_taken !== undefined && turns_taken > 0
                    ? turns_taken
                    : prev.turnsTaken;

                console.log('🎯 Final state update:', {
                    finalTurnsTaken,
                    phase: phase || prev.phase,
                    winner: winner || prev.winner,
                });

                return {
                    ...prev,
                    guesses: guesses || [...prev.guesses.slice(0, -1), guess],
                    turnsTaken: finalTurnsTaken,
                    phase: phase || prev.phase,
                    winner: winner || prev.winner,
                };
            });
        }

        // BOTH: Receive initial game state sync
        if (message.type === 'game_state' || message.type === 'game_update') {
            setGameState(prev => {
                console.log('📦 Received game state sync:', {
                    type: message.type,
                    messageTurns: message.turns_taken,
                    prevTurns: prev.turnsTaken,
                    messagePhase: message.phase,
                    prevPhase: prev.phase,
                });

                const updates: any = {};

                if (message.hider) updates.hiderAddress = message.hider;
                if (message.seeker && !prev.seekerAddress) updates.seekerAddress = message.seeker;
                if (message.phase) updates.phase = message.phase;
                if (message.winner) updates.winner = message.winner;

                // CRITICAL: Only update turnsTaken if message has a valid value AND it's greater than current
                if (message.turns_taken !== undefined && message.turns_taken > prev.turnsTaken) {
                    updates.turnsTaken = message.turns_taken;
                }

                if (message.guesses && message.guesses.length > prev.guesses.length) {
                    updates.guesses = message.guesses;
                }

                // Update grid if we have guesses
                if (message.guesses && message.guesses.length > 0) {
                    setGrid(prevGrid => {
                        const newGrid = prevGrid.map(row => [...row]);
                        message.guesses.forEach((guess: any) => {
                            if (guess.distance >= 0) {
                                newGrid[guess.row][guess.col] = guess.distance;
                            }
                        });
                        return newGrid;
                    });
                }

                return { ...prev, ...updates };
            });
        }
    }, [publicKey]); // Only depend on publicKey, not gameState!

    const { isConnected: wsConnected, pushStateUpdate } = useGameSync({
        gameId: gameState.gameId,
        onGameUpdate: handleGameUpdate,
        enabled: !!gameState.gameId, // Enable for both blockchain and demo mode
    });

    // Store pushStateUpdate in ref
    pushStateUpdateRef.current = pushStateUpdate;

    // Sync initial game state when hider commits location
    useEffect(() => {
        if (!useBlockchain && wsConnected && gameState.hiderAddress === publicKey && gameState.hiderPosition) {
            // Hider syncs initial state when they commit their position
            pushStateUpdate({
                type: 'game_state',
                phase: gameState.phase,
                hider: gameState.hiderAddress,
                seeker: gameState.seekerAddress,
                grid_size: gameState.gridSize,
                max_turns: gameState.maxTurns,
                turns_taken: 0,
                guesses: [],
            });
        }
    }, [useBlockchain, wsConnected, gameState.hiderAddress, gameState.hiderPosition, publicKey, pushStateUpdate, gameState.phase, gameState.seekerAddress, gameState.gridSize, gameState.maxTurns]);

    // Create new game as hider
    const createGame = useCallback(async (
        hiderAddress: string,
        gridSize: number = 10,
        maxTurns: number = 20
    ) => {
        try {
            if (useBlockchain && signTransaction) {
                console.log('🎮 Creating game on blockchain...');
                const gameId = await stellarContract.createGame(
                    hiderAddress,
                    gridSize,
                    maxTurns,
                    signTransaction
                );

                setGameState({
                    gameId: gameId.toString(),
                    phase: 'hiding',
                    hiderAddress,
                    seekerAddress: null,
                    gridSize,
                    maxTurns,
                    turnsTaken: 0,
                    hiderPosition: null,
                    commitment: null,
                    guesses: [],
                    winner: null,
                    startTime: null,
                });

                setGrid(createGrid(gridSize));
                return gameId.toString();
            }
        } catch (error) {
            console.warn('❌ Blockchain unavailable, using local mode:', error);
            setUseBlockchain(false);
        }

        // Fallback to local mode
        console.log('🎮 Creating game in local mode...');
        const gameId = Math.random().toString(36).substring(2, 10).toUpperCase();

        setGameState({
            gameId,
            phase: 'hiding',
            hiderAddress,
            seekerAddress: null,
            gridSize,
            maxTurns,
            turnsTaken: 0,
            hiderPosition: null,
            commitment: null,
            guesses: [],
            winner: null,
            startTime: null,
        });

        setGrid(createGrid(gridSize));
        return gameId;
    }, [useBlockchain, signTransaction]);

    // Join existing game as seeker
    const joinGame = useCallback(async (gameId: string, seekerAddress: string) => {
        // IMPORTANT: Clear any local hider state when joining as seeker
        setHiderSalt(null);

        try {
            if (useBlockchain && signTransaction) {
                console.log('🤝 Joining game on blockchain...');
                await stellarContract.joinGame(
                    parseInt(gameId),
                    seekerAddress,
                    signTransaction
                );

                // Fetch game state from blockchain
                const gameData = await stellarContract.getGame(parseInt(gameId));

                setGameState({
                    gameId,
                    phase: 'seeking',
                    hiderAddress: gameData?.hider || null,
                    seekerAddress,
                    gridSize: gameData?.grid_size || 10,
                    maxTurns: gameData?.max_turns || 20,
                    turnsTaken: 0,
                    hiderPosition: null, // Seeker should NEVER know this
                    commitment: null,
                    guesses: [],
                    winner: null,
                    startTime: Date.now(),
                });

                setGrid(createGrid(gameData?.grid_size || 10));

                return true;
            }
        } catch (error) {
            console.warn('❌ Blockchain join failed, using local mode:', error);
            setUseBlockchain(false);
        }

        // Fallback to local mode
        console.log('🤝 Joining game in local mode...');
        setGameState(prev => ({
            ...prev,
            gameId,
            phase: 'seeking',
            seekerAddress,
            hiderAddress: null, // Will be set from WebSocket update
            hiderPosition: null, // Clear hider position for seeker
            commitment: null,
            guesses: [],
            turnsTaken: 0,
            startTime: Date.now(),
        }));

        setGrid(createGrid(gameState.gridSize));

        return true;
    }, [useBlockchain, signTransaction, gameState.gridSize]);

    // Hider commits to location
    const commitHiderLocation = useCallback(async (row: number, col: number) => {
        const salt = generateSalt();
        setHiderSalt(salt);

        const commitment = await commitLocation(row, col, salt);

        try {
            if (useBlockchain && gameState.gameId && gameState.hiderAddress && signTransaction) {
                console.log('🔒 Committing location to blockchain...');
                // Convert commitment string to bytes
                const commitmentBytes = new Uint8Array(32);
                // Use a simple hash of the commitment for now
                const encoder = new TextEncoder();
                const data = encoder.encode(commitment);
                commitmentBytes.set(data.slice(0, 32));

                await stellarContract.commitLocation(
                    parseInt(gameState.gameId),
                    gameState.hiderAddress,
                    commitmentBytes,
                    signTransaction
                );
            }
        } catch (error) {
            console.warn('❌ Blockchain commit failed, using local mode:', error);
            setUseBlockchain(false);
        }

        setGameState(prev => ({
            ...prev,
            hiderPosition: { row, col },
            commitment,
            phase: 'seeking',
            startTime: Date.now(),
        }));

        return commitment;
    }, [gameState.gameId, gameState.hiderAddress, useBlockchain, signTransaction]);

    // Seeker makes a guess - TURN-BASED: Send request to hider
    const makeGuess = useCallback(async (row: number, col: number) => {
        console.log(`🎯 Seeker making guess at (${row},${col})`);

        // Add guess with placeholder distance
        const guess: Guess = {
            row,
            col,
            distance: -1, // Will be updated when hider responds
            timestamp: Date.now(),
        };

        // Update local state optimistically
        setGameState(prev => ({
            ...prev,
            guesses: [...prev.guesses, guess],
            turnsTaken: prev.turnsTaken + 1,
        }));

        // Send guess request to hider
        if (pushStateUpdateRef.current) {
            pushStateUpdateRef.current({
                type: 'guess_request',
                guess: { row, col },
                seeker: gameState.seekerAddress,
                gameId: gameState.gameId,
            });
        }

        return { distance: -1, isFound: false, proof: '0x00' };
    }, [gameState.seekerAddress, gameState.gameId]);

    // Update grid with distance
    const resetGame = useCallback(() => {
        setGameState({
            gameId: null,
            phase: 'menu',
            hiderAddress: null,
            seekerAddress: null,
            gridSize: 10,
            maxTurns: 20,
            turnsTaken: 0,
            hiderPosition: null,
            commitment: null,
            guesses: [],
            winner: null,
            startTime: null,
        });
        setHiderSalt(null);
        setGrid(createGrid(10));
        setUseBlockchain(true);
    }, []);

    // Get remaining turns
    const getRemainingTurns = useCallback(() => {
        return gameState.maxTurns - gameState.turnsTaken;
    }, [gameState.maxTurns, gameState.turnsTaken]);

    // Check if seeker has lost
    const hasSeekerLost = useCallback(() => {
        return gameState.turnsTaken >= gameState.maxTurns && gameState.winner !== 'seeker';
    }, [gameState.turnsTaken, gameState.maxTurns, gameState.winner]);

    // Get best guess
    const getBestGuess = useCallback(() => {
        if (gameState.guesses.length === 0) return null;
        return gameState.guesses.reduce((best, guess) =>
            guess.distance < best.distance ? guess : best
        );
    }, [gameState.guesses]);

    return {
        gameState,
        grid,
        hiderSalt,
        useBlockchain,
        createGame,
        joinGame,
        commitHiderLocation,
        makeGuess,
        resetGame,
        getRemainingTurns,
        hasSeekerLost,
        getBestGuess,
        getDistanceColor,
        getDistanceHint,
    };
}
