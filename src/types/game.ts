// Types for ZK Hide and Seek

export type GamePhase = 'menu' | 'create' | 'join' | 'hiding' | 'seeking' | 'found' | 'timeout';

export interface Position {
  row: number;
  col: number;
}

export interface Guess {
  row: number;
  col: number;
  distance: number; // Manhattan distance (0 = found)
  timestamp: number;
}

export interface GameState {
  gameId: string | null;
  phase: GamePhase;
  hiderAddress: string | null;
  seekerAddress: string | null;
  gridSize: number;
  maxTurns: number;
  turnsTaken: number;
  hiderPosition: Position | null; // Only known to hider until found
  commitment: string | null;
  guesses: Guess[];
  winner: string | null; // 'hider' | 'seeker' | null
  startTime: number | null;
}

export interface Player {
  address: string;
  name: string;
  isHider: boolean;
}

// Generate random salt for commitment
export function generateSalt(): bigint {
  const bytes = new Uint8Array(32);
  crypto.getRandomValues(bytes);
  let salt = BigInt(0);
  for (const byte of bytes) {
    salt = (salt << BigInt(8)) | BigInt(byte);
  }
  return salt;
}

// Commit to a location (row, col) with salt
export async function commitLocation(
  row: number,
  col: number,
  salt: bigint
): Promise<string> {
  // Simplified Poseidon-like hash
  const F = BigInt('21888242871839275222246405745257275088548364400416034343698204186575808495617');
  
  // Hash inputs: row, col, salt
  let hash = (BigInt(row) + BigInt(col) * BigInt(256) + salt * BigInt(65536)) % F;
  
  // Add some rounds for better mixing
  for (let i = 0; i < 8; i++) {
    hash = (hash * hash * hash) % F;
    hash = (hash + BigInt(i + 1) * salt) % F;
  }
  
  return '0x' + hash.toString(16).padStart(64, '0');
}

// Verify commitment matches
export async function verifyCommitment(
  row: number,
  col: number,
  salt: bigint,
  expectedCommitment: string
): Promise<boolean> {
  const computed = await commitLocation(row, col, salt);
  return computed.toLowerCase() === expectedCommitment.toLowerCase();
}

// Calculate Manhattan distance between two positions
export function calculateDistance(pos1: Position, pos2: Position): number {
  return Math.abs(pos1.row - pos2.row) + Math.abs(pos1.col - pos2.col);
}

// Generate ZK proof for guess
export async function generateGuessProof(
  hiderRow: number,
  hiderCol: number,
  hiderSalt: bigint,
  guessRow: number,
  guessCol: number,
  isFound: boolean
): Promise<Uint8Array> {
  // In production, this would generate a real ZK proof
  // For demo, create a simulated proof
  
  const data = [
    hiderRow.toString(),
    hiderCol.toString(),
    hiderSalt.toString(16),
    guessRow.toString(),
    guessCol.toString(),
    isFound ? '1' : '0',
  ].join('|');
  
  const encoder = new TextEncoder();
  const hashBuffer = await crypto.subtle.digest('SHA-512', encoder.encode(data));
  return new Uint8Array(hashBuffer);
}

// Verify guess proof (simplified)
export async function verifyGuessProof(
  proof: Uint8Array,
  _commitment: string,
  _guessRow: number,
  _guessCol: number,
  _claimedDistance: number
): Promise<boolean> {
  // In production, verify actual ZK proof
  // For demo, check proof is valid format
  if (proof.length !== 64) return false;
  
  // Check proof is non-zero
  return proof.some(byte => byte !== 0);
}

// Get distance color (for visual feedback)
export function getDistanceColor(distance: number, maxDistance: number): string {
  const ratio = Math.min(distance / maxDistance, 1);
  
  if (distance === 0) return 'bg-emerald-500'; // Found!
  if (ratio < 0.2) return 'bg-red-500'; // Very close
  if (ratio < 0.4) return 'bg-orange-500'; // Close
  if (ratio < 0.6) return 'bg-yellow-500'; // Medium
  if (ratio < 0.8) return 'bg-blue-500'; // Far
  return 'bg-slate-500'; // Very far
}

// Get distance text hint
export function getDistanceHint(distance: number): string {
  if (distance === 0) return '🎉 Found!';
  if (distance === 1) return '🔥 Burning hot!';
  if (distance <= 3) return '🔥 Very hot!';
  if (distance <= 5) return '😅 Getting warm!';
  if (distance <= 8) return '😐 Warm';
  if (distance <= 12) return '🥶 Cold';
  return '🧊 Freezing cold!';
}

// Create empty grid
export function createGrid(size: number): (number | null)[][] {
  return Array(size).fill(null).map(() => Array(size).fill(null));
}

// Export for Noir circuit
export function exportForNoir(
  hiderRow: number,
  hiderCol: number,
  salt: bigint,
  guessRow: number,
  guessCol: number,
  commitment: string
): string {
  return JSON.stringify({
    hider_row: hiderRow,
    hider_col: hiderCol,
    hider_salt: salt.toString(),
    seeker_row: guessRow,
    seeker_col: guessCol,
    commitment,
  }, null, 2);
}
