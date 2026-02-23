// Hiding Section - Hider selects their secret location

import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Eye, Lock, MapPin, Check } from 'lucide-react';

interface HidingSectionProps {
  gameId: string;
  gridSize: number;
  onCommitLocation: (row: number, col: number) => Promise<string>;
  onCancel: () => void;
}

export function HidingSection({ gameId, gridSize, onCommitLocation, onCancel }: HidingSectionProps) {
  const [selectedPos, setSelectedPos] = useState<{ row: number; col: number } | null>(null);
  const [isCommitting, setIsCommitting] = useState(false);
  const [committed, setCommitted] = useState(false);
  const [commitment, setCommitment] = useState<string | null>(null);

  const handleCellClick = (row: number, col: number) => {
    if (committed) return;
    setSelectedPos({ row, col });
  };

  const handleCommit = async () => {
    if (!selectedPos) return;

    setIsCommitting(true);
    try {
      const comm = await onCommitLocation(selectedPos.row, selectedPos.col);
      setCommitment(comm);
      setCommitted(true);
    } catch (error) {
      console.error('Failed to commit:', error);
    } finally {
      setIsCommitting(false);
    }
  };

  return (
    <div className="min-h-screen flex flex-col items-center justify-center p-4 bg-gradient-to-b from-slate-950 via-slate-900 to-slate-950">
      {/* Header */}
      <div className="text-center mb-8">
        <div className="flex items-center justify-center gap-3 mb-4">
          <div className="p-3 bg-emerald-500/10 rounded-xl">
            <Eye className="w-8 h-8 text-emerald-400" />
          </div>
          <div>
            <h1 className="text-2xl font-bold text-white">Hide Yourself!</h1>
            <p className="text-slate-400">Game ID: <span className="font-mono text-emerald-400">{gameId}</span></p>
          </div>
        </div>
      </div>

      {!committed ? (
        <>
          {/* Instructions */}
          <Card className="bg-slate-900/50 border-slate-800 max-w-md w-full mb-6">
            <CardContent className="p-4">
              <div className="flex items-start gap-3">
                <MapPin className="w-5 h-5 text-emerald-400 mt-0.5" />
                <div>
                  <h3 className="font-medium text-white">Select Your Hiding Spot</h3>
                  <p className="text-sm text-slate-400 mt-1">
                    Click on a cell in the grid below to choose your secret location.
                    Once you commit, a ZK proof will be generated that hides your position
                    from the seeker!
                  </p>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Grid */}
          <div
            className="inline-grid gap-2 p-4 bg-slate-800/50 rounded-xl border border-slate-700 mb-6"
            style={{ gridTemplateColumns: `repeat(${gridSize}, minmax(0, 1fr))` }}
          >
            {Array.from({ length: gridSize }, (_, row) =>
              Array.from({ length: gridSize }, (_, col) => {
                const isSelected = selectedPos?.row === row && selectedPos?.col === col;

                return (
                  <button
                    key={`${row}-${col}`}
                    onClick={() => handleCellClick(row, col)}
                    className={`
                      w-10 h-10 sm:w-12 sm:h-12 rounded-lg flex items-center justify-center
                      text-sm font-bold transition-all duration-200
                      border-2
                      ${isSelected
                        ? 'bg-emerald-500 border-emerald-400 text-white scale-110'
                        : 'bg-slate-700/50 border-slate-600 hover:bg-slate-600 hover:border-slate-500'
                      }
                    `}
                  >
                    {isSelected && <Eye className="w-5 h-5" />}
                  </button>
                );
              })
            )}
          </div>

          {/* Selected position */}
          {selectedPos && (
            <div className="mb-6 text-center">
              <p className="text-slate-400">
                Selected: <span className="text-emerald-400 font-mono">
                  {String.fromCharCode(65 + selectedPos.col)}{selectedPos.row + 1}
                </span>
              </p>
            </div>
          )}

          {/* Actions */}
          <div className="flex gap-4">
            <Button
              variant="outline"
              onClick={onCancel}
              className="border-slate-700 text-slate-400 hover:text-white hover:bg-slate-800"
            >
              Cancel
            </Button>
            <Button
              onClick={handleCommit}
              disabled={!selectedPos || isCommitting}
              className="bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50"
            >
              {isCommitting ? (
                <>
                  <Lock className="w-4 h-4 mr-2 animate-pulse" />
                  Generating ZK Commitment...
                </>
              ) : (
                <>
                  <Lock className="w-4 h-4 mr-2" />
                  Commit Location
                </>
              )}
            </Button>
          </div>
        </>
      ) : (
        <>
          {/* Committed state */}
          <Card className="bg-emerald-500/10 border-emerald-500/30 max-w-md w-full mb-6">
            <CardContent className="p-6 text-center">
              <div className="w-16 h-16 bg-emerald-500/20 rounded-full flex items-center justify-center mx-auto mb-4">
                <Check className="w-8 h-8 text-emerald-400" />
              </div>
              <h3 className="text-xl font-bold text-emerald-400 mb-2">Location Committed!</h3>
              <p className="text-slate-400 mb-4">
                Your hiding spot is now locked with a ZK commitment.
                The seeker cannot see where you are!
              </p>
              <div className="bg-slate-900 rounded-lg p-3">
                <p className="text-xs text-slate-500 mb-1">ZK Commitment</p>
                <p className="font-mono text-xs text-emerald-400 break-all">
                  {commitment}
                </p>
              </div>
            </CardContent>
          </Card>

          <p className="text-slate-400 text-center mb-4">
            Waiting for seeker to join...
          </p>

          <div className="flex items-center justify-center gap-2 text-sm text-slate-500">
            <div className="w-2 h-2 bg-emerald-400 rounded-full animate-pulse"></div>
            <span>Share Game ID: <span className="font-mono text-emerald-400">{gameId}</span></span>
          </div>
        </>
      )}
    </div>
  );
}
