// Game Grid Component for ZK Hide and Seek

import { cn } from '@/lib/utils';
import type { Position, Guess } from '@/types/game';
import { getDistanceColor } from '@/types/game';
import { Target, Eye, MapPin, Footprints } from 'lucide-react';

interface GameGridProps {
  size: number;
  guesses: Guess[];
  hiderPosition: Position | null;
  isHider: boolean;
  isSeeking: boolean;
  onCellClick: (row: number, col: number) => void;
  className?: string;
}

export function GameGrid({
  size,
  guesses,
  hiderPosition,
  isHider,
  isSeeking,
  onCellClick,
  className,
}: GameGridProps) {
  const maxDistance = size * 2; // Maximum possible Manhattan distance
  
  // Check if a cell has been guessed
  const getGuessAt = (row: number, col: number): Guess | undefined => {
    return guesses.find(g => g.row === row && g.col === col);
  };

  return (
    <div className={cn('flex flex-col items-center', className)}>
      {/* Grid */}
      <div 
        className="inline-grid gap-1 p-4 bg-slate-800/50 rounded-xl border border-slate-700"
        style={{ 
          gridTemplateColumns: `repeat(${size}, minmax(0, 1fr))`,
        }}
      >
        {Array.from({ length: size }, (_, row) => (
          Array.from({ length: size }, (_, col) => {
            const guess = getGuessAt(row, col);
            const isGuessed = !!guess;
            const isHiderPos = hiderPosition?.row === row && hiderPosition?.col === col;
            
            return (
              <GridCell
                key={`${row}-${col}`}
                row={row}
                col={col}
                guess={guess}
                isHiderPos={isHiderPos}
                isGuessed={isGuessed}
                isHider={isHider}
                isSeeking={isSeeking}
                maxDistance={maxDistance}
                onClick={() => onCellClick(row, col)}
              />
            );
          })
        ))}
      </div>

      {/* Legend */}
      <div className="flex flex-wrap justify-center gap-4 mt-4 text-xs text-slate-400">
        <div className="flex items-center gap-1">
          <div className="w-3 h-3 rounded bg-emerald-500" />
          <span>Found!</span>
        </div>
        <div className="flex items-center gap-1">
          <div className="w-3 h-3 rounded bg-red-500" />
          <span>Very Close</span>
        </div>
        <div className="flex items-center gap-1">
          <div className="w-3 h-3 rounded bg-orange-500" />
          <span>Close</span>
        </div>
        <div className="flex items-center gap-1">
          <div className="w-3 h-3 rounded bg-yellow-500" />
          <span>Warm</span>
        </div>
        <div className="flex items-center gap-1">
          <div className="w-3 h-3 rounded bg-blue-500" />
          <span>Cold</span>
        </div>
        <div className="flex items-center gap-1">
          <div className="w-3 h-3 rounded bg-slate-500" />
          <span>Very Cold</span>
        </div>
      </div>
    </div>
  );
}

// Individual grid cell
interface GridCellProps {
  row: number;
  col: number;
  guess?: Guess;
  isHiderPos: boolean;
  isGuessed: boolean;
  isHider: boolean;
  isSeeking: boolean;
  maxDistance: number;
  onClick: () => void;
}

function GridCell({
  row,
  col,
  guess,
  isHiderPos,
  isGuessed,
  isHider,
  isSeeking,
  maxDistance,
  onClick,
}: GridCellProps) {
  const canClick = isSeeking && !isGuessed;
  
  // Get cell content and styling
  const getCellContent = () => {
    // If guessed, show distance
    if (isGuessed && guess) {
      const colorClass = getDistanceColor(guess.distance, maxDistance);
      
      if (guess.distance === 0) {
        return {
          className: cn(colorClass, 'text-white'),
          content: <Target className="w-5 h-5" />,
        };
      }
      
      return {
        className: cn(colorClass, 'text-white/80'),
        content: guess.distance,
      };
    }
    
    // If hider and this is hider's position, show eye icon
    if (isHider && isHiderPos) {
      return {
        className: 'bg-emerald-500/30 border-2 border-emerald-500 text-emerald-400',
        content: <Eye className="w-4 h-4" />,
      };
    }
    
    // Default empty cell
    return {
      className: cn(
        'bg-slate-700/50 hover:bg-slate-600/50',
        canClick && 'cursor-pointer hover:bg-slate-600'
      ),
      content: null,
    };
  };

  const { className, content } = getCellContent();

  return (
    <button
      onClick={onClick}
      disabled={!canClick}
      className={cn(
        'w-10 h-10 sm:w-12 sm:h-12 rounded-lg flex items-center justify-center',
        'text-sm font-bold transition-all duration-200',
        'border border-slate-600/50',
        className,
        canClick && 'hover:scale-105 active:scale-95',
        !canClick && 'cursor-default'
      )}
      title={`Row ${row + 1}, Col ${col + 1}`}
    >
      {content}
    </button>
  );
}

// Guess history component
interface GuessHistoryProps {
  guesses: Guess[];
  className?: string;
}

export function GuessHistory({ guesses, className }: GuessHistoryProps) {
  if (guesses.length === 0) return null;

  return (
    <div className={cn('bg-slate-800/50 rounded-xl p-4 border border-slate-700', className)}>
      <h3 className="text-sm font-medium text-slate-300 mb-3 flex items-center gap-2">
        <Footprints className="w-4 h-4" />
        Guess History
      </h3>
      <div className="space-y-2 max-h-48 overflow-y-auto">
        {[...guesses].reverse().map((guess, idx) => (
          <div
            key={idx}
            className={cn(
              'flex items-center justify-between p-2 rounded',
              guess.distance === 0 ? 'bg-emerald-500/20' : 'bg-slate-700/50'
            )}
          >
            <div className="flex items-center gap-2">
              <MapPin className="w-3 h-3 text-slate-400" />
              <span className="text-sm text-slate-300">
                {String.fromCharCode(65 + guess.col)}{guess.row + 1}
              </span>
            </div>
            <div className="flex items-center gap-2">
              <span className={cn(
                'text-xs px-2 py-0.5 rounded',
                guess.distance === 0 
                  ? 'bg-emerald-500 text-white' 
                  : 'bg-slate-600 text-slate-300'
              )}>
                {guess.distance === 0 ? 'FOUND!' : `Distance: ${guess.distance}`}
              </span>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
