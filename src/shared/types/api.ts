// API types for client-server communication

import { GameState, PowerUp } from './game.js';

export interface ApiResponse<T = unknown> {
  success: boolean;
  data?: T;
  error?: string;
}

export interface StartGameRequest {
  seed?: string;
  difficulty?: 'easy' | 'normal' | 'hard';
}

export interface StartGameResponse {
  gameState: GameState;
  sessionId: string;
}

export interface PlayerActionRequest {
  sessionId: string;
  action: PlayerAction;
}

export interface PlayerAction {
  type: 'move' | 'cast_spell' | 'select_powerup';
  direction?: number; // Direction enum value
  spellType?: 'fireball' | 'ice_shard' | 'ice_barrier';
  targetPosition?: { row: number; col: number };
  powerUpId?: string;
}

export interface GameUpdateResponse {
  gameState: GameState;
  events: GameEvent[];
}

export interface GameEvent {
  type: 'entity_spawned' | 'entity_destroyed' | 'spell_cast' | 'wave_complete' | 'game_over';
  entityId?: string;
  position?: { row: number; col: number };
  damage?: number;
  message?: string;
}

export interface GetPowerUpsResponse {
  powerUps: PowerUp[];
}

export interface SaveScoreRequest {
  sessionId: string;
  score: number;
  wave: number;
  username?: string;
}

export interface LeaderboardEntry {
  username: string;
  score: number;
  wave: number;
  timestamp: number;
}

export interface GetLeaderboardResponse {
  entries: LeaderboardEntry[];
}
