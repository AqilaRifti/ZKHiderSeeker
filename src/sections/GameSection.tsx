// Game Section - Seeker searches for hider

import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { GameGrid, GuessHistory } from '@/components/GameGrid';
import { Progress } from '@/components/ui/progress';
import type { Position, Guess } from '@/types/game';
import { getDistanceHint } from '@/types/game';
import { Search, Target, Footprints, Clock, Trophy, AlertTriangle } from 'lucide-react';

interface GameSectionProps {
  gameId: string;
  gridSize: number;
  maxTurns: number;
  turnsTaken: number;
  guesses: Guess[];
  hiderPosition: Position | null;
  isHider: boolean;
  isSeeker: boolean;
  winner: string | null;
  onMakeGuess: (row: number, col: number) => Promise<{ distance: number; isFound: boolean }>;
  onReset: () => void;
}

export function GameSection({
  gameId,
  gridSize,
  maxTurns,
  turnsTaken,
  guesses,
  hiderPosition,
  isHider,
  isSeeker,
  winner,
  onMakeGuess,
  onReset,
}: GameSectionProps) {
  const [lastGuess, setLastGuess] = useState<Guess | null>(null);
  const [isGuessing, setIsGuessing] = useState(false);

  const remainingTurns = maxTurns - turnsTaken;
  const progressPercent = (turnsTaken / maxTurns) * 100;

  const handleCellClick = async (row: number, col: number) => {
    if (!isSeeker || isGuessing || winner) return;

    // Check if already guessed
    if (guesses.some(g => g.row === row && g.col === col)) return;

    setIsGuessing(true);
    try {
      const result = await onMakeGuess(row, col);
      const guess: Guess = {
        row,
        col,
        distance: result.distance,
        timestamp: Date.now(),
      };
      setLastGuess(guess);
    } finally {
      setIsGuessing(false);
    }
  };

  // Game over states
  if (winner === 'seeker') {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center p-4 bg-gradient-to-b from-slate-950 via-slate-900 to-slate-950">
        <Card className="bg-emerald-500/10 border-emerald-500/30 max-w-md w-full">
          <CardContent className="p-8 text-center">
            <div className="w-20 h-20 bg-emerald-500/20 rounded-full flex items-center justify-center mx-auto mb-4">
              <Trophy className="w-10 h-10 text-emerald-400" />
            </div>
            <h2 className="text-3xl font-bold text-emerald-400 mb-2">Found!</h2>
            <p className="text-slate-400 mb-4">
              The seeker found the hider in <span className="text-white font-bold">{turnsTaken}</span> turns!
            </p>
            {hiderPosition && (
              <div className="bg-slate-900 rounded-lg p-4 mb-4">
                <p className="text-sm text-slate-500 mb-1">Hider was at</p>
                <p className="text-2xl font-mono text-emerald-400">
                  {String.fromCharCode(65 + hiderPosition.col)}{hiderPosition.row + 1}
                </p>
              </div>
            )}
            <Button onClick={onReset} className="bg-emerald-600 hover:bg-emerald-700">
              Play Again
            </Button>
          </CardContent>
        </Card>
      </div>
    );
  }

  if (winner === 'hider' || remainingTurns === 0) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center p-4 bg-gradient-to-b from-slate-950 via-slate-900 to-slate-950">
        <Card className="bg-amber-500/10 border-amber-500/30 max-w-md w-full">
          <CardContent className="p-8 text-center">
            <div className="w-20 h-20 bg-amber-500/20 rounded-full flex items-center justify-center mx-auto mb-4">
              <AlertTriangle className="w-10 h-10 text-amber-400" />
            </div>
            <h2 className="text-3xl font-bold text-amber-400 mb-2">Time's Up!</h2>
            <p className="text-slate-400 mb-4">
              The seeker ran out of turns. The hider wins!
            </p>
            {hiderPosition && (
              <div className="bg-slate-900 rounded-lg p-4 mb-4">
                <p className="text-sm text-slate-500 mb-1">Hider was at</p>
                <p className="text-2xl font-mono text-amber-400">
                  {String.fromCharCode(65 + hiderPosition.col)}{hiderPosition.row + 1}
                </p>
              </div>
            )}
            <Button onClick={onReset} className="bg-amber-600 hover:bg-amber-700">
              Play Again
            </Button>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-b from-slate-950 via-slate-900 to-slate-950 p-4">
      {/* Header */}
      <div className="flex items-center justify-between mb-4">
        <div className="flex items-center gap-3">
          <div className="p-2 bg-emerald-500/10 rounded-lg">
            <Search className="w-6 h-6 text-emerald-400" />
          </div>
          <div>
            <h1 className="text-xl font-bold text-white">ZK Hide & Seek</h1>
            <p className="text-sm text-slate-400">Game: <span className="font-mono text-emerald-400">{gameId}</span></p>
          </div>
        </div>

        {/* Turn counter */}
        <div className="flex items-center gap-4">
          <div className="text-right">
            <div className="flex items-center gap-2 text-slate-400 text-sm">
              <Footprints className="w-4 h-4" />
              <span>Turns</span>
            </div>
            <div className="text-2xl font-bold text-white">
              {turnsTaken} <span className="text-slate-500">/ {maxTurns}</span>
            </div>
          </div>
        </div>
      </div>

      {/* Progress bar */}
      <div className="mb-4">
        <Progress value={progressPercent} className="h-2" />
      </div>

      {/* Last guess feedback */}
      {lastGuess && lastGuess.distance > 0 && (
        <Card className="mb-4 border-amber-500/30">
          <CardContent className="p-4 flex items-center justify-between">
            <div className="flex items-center gap-3">
              <Target className="w-5 h-5 text-amber-400" />
              <div>
                <p className="text-sm text-slate-400">Last Guess</p>
                <p className="text-lg font-mono text-white">
                  {String.fromCharCode(65 + lastGuess.col)}{lastGuess.row + 1}
                </p>
              </div>
            </div>
            <div className="text-right">
              <p className="text-2xl font-bold text-amber-400">{lastGuess.distance}</p>
              <p className="text-xs text-slate-500">cells away</p>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Main game area */}
      <div className="grid lg:grid-cols-3 gap-4">
        {/* Grid */}
        <div className="lg:col-span-2">
          <GameGrid
            size={gridSize}
            guesses={guesses}
            hiderPosition={isHider ? hiderPosition : null}
            isHider={isHider}
            isSeeking={isSeeker && !winner}
            onCellClick={handleCellClick}
          />
        </div>

        {/* Sidebar */}
        <div className="space-y-4">
          {/* Status card */}
          <Card className="bg-slate-900/50 border-slate-800">
            <CardContent className="p-4">
              <h3 className="text-sm font-medium text-slate-300 mb-3 flex items-center gap-2">
                <Clock className="w-4 h-4" />
                Game Status
              </h3>

              <div className="space-y-2 text-sm">
                <div className="flex justify-between">
                  <span className="text-slate-400">Remaining Turns</span>
                  <span className={remainingTurns <= 5 ? 'text-red-400 font-bold' : 'text-white'}>
                    {remainingTurns}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-400">Guesses Made</span>
                  <span className="text-white">{turnsTaken}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-400">Grid Size</span>
                  <span className="text-white">{gridSize}x{gridSize}</span>
                </div>
              </div>

              {lastGuess && (
                <div className="mt-4 pt-4 border-t border-slate-800">
                  <p className="text-xs text-slate-500 mb-1">Hint</p>
                  <p className="text-sm text-amber-400">{getDistanceHint(lastGuess.distance)}</p>
                </div>
              )}
            </CardContent>
          </Card>

          {/* Guess history */}
          <GuessHistory guesses={guesses} />
        </div>
      </div>

      {/* Instructions */}
      {isSeeker && (
        <>
          <Card className="mt-4 bg-blue-500/10 border-blue-500/30">
            <CardContent className="p-4">
              <p className="text-sm text-blue-400">
                <strong>How to play:</strong> Click on grid cells to search.
                The number shown is the <strong>Manhattan distance</strong> to the hider
                (|row difference| + |column difference|). Use this to narrow down the location!
              </p>
            </CardContent>
          </Card>

          <Card className="mt-4 bg-amber-500/10 border-amber-500/30">
            <CardContent className="p-4">
              <p className="text-sm text-amber-400">
                <strong>⚠️ Important:</strong> The hider and seeker must use different browsers or devices.
                If you created the game in this browser, open a new incognito window or use another device to join as seeker.
              </p>
            </CardContent>
          </Card>
        </>
      )}
    </div>
  );
}
