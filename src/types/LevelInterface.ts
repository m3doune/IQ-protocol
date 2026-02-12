/**
 * Core Level Interface - The Protocol
 * 
 * Every level component MUST implement this interface.
 * This enables AI-first extensibility: just drop a new component
 * implementing LevelProps into /src/levels/ and register it.
 */

export interface LevelProps {
  /** Difficulty scale 1-10 */
  difficulty: number;
  
  /** Called when player successfully completes the level */
  onSuccess: (performanceData: LevelPerformanceData) => void;
  
  /** Called when player fails/time runs out */
  onFailure: (performanceData?: LevelPerformanceData) => void;
  
  /** Whether this is a multiplayer session */
  isMultiplayer: boolean;
  
  /** Opponent state for visualization (blinded data) */
  opponentState?: OpponentState | null;
}

export interface LevelPerformanceData {
  /** Time taken in milliseconds */
  time: number;
  
  /** Number of moves/actions taken */
  moves: number;
  
  /** Optional: Additional metrics specific to the level */
  metadata?: Record<string, number>;
}

export interface OpponentState {
  /** Progress indicator (0-100, blinded) */
  progress: number;
  
  /** Last activity timestamp */
  lastActivity: number;
  
  /** Generic state blob - level-specific data, blinded/abstracted */
  state: unknown;
}

/** Level component type - React component implementing LevelProps */
export type LevelComponent = React.ComponentType<LevelProps>;

/** Level metadata for registry */
export interface LevelDefinition {
  id: string;
  name: string;
  description: string;
  component: LevelComponent;
  category: 'pattern' | 'logic' | 'memory' | 'speed' | 'spatial';
}

/** Generic game state for multiplayer sync */
export interface GameState {
  /** Current level ID */
  currentLevelId: string;
  
  /** Level-specific puzzle state (generic JSON) */
  puzzleData: unknown;
  
  /** Player states */
  players: Record<string, PlayerState>;
  
  /** Game phase */
  phase: 'waiting' | 'playing' | 'completed';
  
  /** Global timer */
  startTime: number | null;
  endTime: number | null;
}

export interface PlayerState {
  id: string;
  score: number;
  ready: boolean;
  performance: LevelPerformanceData | null;
  /** Generic state blob for level-specific data */
  state: unknown;
}

/** Multiplayer broadcast event types */
export type GameEvent =
  | { type: 'PLAYER_READY'; playerId: string }
  | { type: 'LEVEL_START'; levelId: string; timestamp: number }
  | { type: 'LEVEL_COMPLETE'; playerId: string; performance: LevelPerformanceData }
  | { type: 'STATE_UPDATE'; playerId: string; state: unknown }
  | { type: 'GAME_END'; winnerId: string };