import { useState, useCallback } from 'react';
import type { GameState, Guess } from '@/types/game';
import {
  generateSalt,
  commitLocation,
  calculateDistance,
  getDistanceColor,
  getDistanceHint,
  createGrid,
} from '@/types/game';

export function useGame() {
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

  // Create new game as hider
  const createGame = useCallback(async (
    hiderAddress: string,
    gridSize: number = 10,
    maxTurns: number = 20
  ) => {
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
  }, []);

  // Join existing game as seeker
  const joinGame = useCallback(async (gameId: string, seekerAddress: string) => {
    setGameState(prev => ({
      ...prev,
      gameId,
      phase: 'seeking',
      seekerAddress,
      startTime: Date.now(),
    }));

    return true;
  }, []);

  // Hider commits to location
  const commitHiderLocation = useCallback(async (row: number, col: number) => {
    const salt = generateSalt();
    setHiderSalt(salt);

    const commitment = await commitLocation(row, col, salt);

    setGameState(prev => ({
      ...prev,
      hiderPosition: { row, col },
      commitment,
      phase: 'seeking',
      startTime: Date.now(),
    }));

    return commitment;
  }, []);

  // Seeker makes a guess
  const makeGuess = useCallback(async (row: number, col: number) => {
    // Demo mode: If hider position not set, generate random distance
    // In production, this would call the smart contract
    if (!gameState.hiderPosition || !hiderSalt) {
      // Demo mode: generate random distance for testing
      const randomDistance = Math.floor(Math.random() * 15);
      const isFound = randomDistance === 0;

      const guess: Guess = {
        row,
        col,
        distance: randomDistance,
        timestamp: Date.now(),
      };

      setGameState(prev => {
        const newGuesses = [...prev.guesses, guess];

        // Update grid with distance
        const newGrid = [...grid];
        newGrid[row][col] = randomDistance;
        setGrid(newGrid);

        return {
          ...prev,
          guesses: newGuesses,
          turnsTaken: prev.turnsTaken + 1,
          phase: isFound ? 'found' : prev.phase,
          winner: isFound ? 'seeker' : prev.winner,
        };
      });

      return { distance: randomDistance, isFound, proof: '0x00' };
    }

    const distance = calculateDistance(gameState.hiderPosition, { row, col });
    const isFound = distance === 0;

    // Generate ZK proof (simplified for demo)
    const proof = '0x00'; // In production, generate actual ZK proof

    const guess: Guess = {
      row,
      col,
      distance,
      timestamp: Date.now(),
    };

    setGameState(prev => {
      const newGuesses = [...prev.guesses, guess];

      // Update grid with distance
      const newGrid = [...grid];
      newGrid[row][col] = distance;
      setGrid(newGrid);

      return {
        ...prev,
        guesses: newGuesses,
        turnsTaken: prev.turnsTaken + 1,
        phase: isFound ? 'found' : prev.phase,
        winner: isFound ? 'seeker' : prev.winner,
      };
    });

    return { distance, isFound, proof };
  }, [gameState.hiderPosition, hiderSalt, grid]);

  // Hider gives up / timeout
  const hiderTimeout = useCallback(() => {
    setGameState(prev => ({
      ...prev,
      phase: 'timeout',
      winner: 'hider',
    }));
  }, []);

  // Reset game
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
  }, []);

  // Get remaining turns
  const getRemainingTurns = useCallback(() => {
    return gameState.maxTurns - gameState.turnsTaken;
  }, [gameState.maxTurns, gameState.turnsTaken]);

  // Check if seeker has lost (max turns reached)
  const hasSeekerLost = useCallback(() => {
    return gameState.turnsTaken >= gameState.maxTurns && gameState.winner !== 'seeker';
  }, [gameState.turnsTaken, gameState.maxTurns, gameState.winner]);

  // Get best guess (closest to hider)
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
    createGame,
    joinGame,
    commitHiderLocation,
    makeGuess,
    hiderTimeout,
    resetGame,
    getRemainingTurns,
    hasSeekerLost,
    getBestGuess,
    getDistanceColor,
    getDistanceHint,
  };
}
