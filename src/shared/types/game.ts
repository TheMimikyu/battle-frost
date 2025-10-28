// Core game types for Frostfall: Defense of the Town

export interface Position {
  x: number;
  y: number;
}

export interface GridPosition {
  row: number;
  col: number;
}

export enum TileType {
  EMPTY = 0,
  WALL = 1,
  WALL_EASY = 2,    // Single hit walls
  WALL_MEDIUM = 3,  // Double hit walls  
  WALL_HARD = 4,    // Triple hit walls
  WATER = 5,
  TOWN_CENTRE = 6,
}

export interface WallTile {
  type: TileType;
  health: number;
  maxHealth: number;
}

export enum EntityType {
  WIZARD = 'wizard',
  WHITE_WALKER = 'white_walker',
  FIREBALL = 'fireball',
  FROST_BALL = 'frost_ball',
  ICE_SHARD = 'ice_shard',
  ICE_BARRIER = 'ice_barrier',
}

export enum Direction {
  UP = 0,
  RIGHT = 1,
  DOWN = 2,
  LEFT = 3,
}

export interface GameEntity {
  id: string;
  type: EntityType;
  position: GridPosition;
  direction: Direction;
  health: number;
  maxHealth: number;
  speed: number;
  isAlive: boolean;
}

export interface Wizard extends GameEntity {
  type: EntityType.WIZARD;
  mana: number;
  maxMana: number;
  manaRegen: number;
  fireballDamage: number;
  fireballRange: number;
}

export interface WhiteWalker extends GameEntity {
  type: EntityType.WHITE_WALKER;
  damage: number;
  targetPosition?: GridPosition;
  lastShotTime: number;
  shootCooldown: number;
  frostballDamage: number;
  frostballRange: number;
}

export interface Projectile extends GameEntity {
  type: EntityType.FIREBALL | EntityType.FROST_BALL | EntityType.ICE_SHARD;
  damage: number;
  range: number;
  distanceTraveled: number;
  ownerId: string;
}

export interface GameMap {
  width: number;
  height: number;
  tiles: TileType[][];
  wallHealth: number[][]; // Health for each wall tile
  townCentrePosition: GridPosition;
}

export interface GameState {
  map: GameMap;
  entities: GameEntity[];
  wizard: Wizard;
  stage: number; // Changed from wave to stage
  score: number;
  gameOver: boolean;
  victory: boolean;
  stageComplete: boolean;
  townCentreHealth: number;
  maxTownCentreHealth: number;
}

export interface PowerUp {
  id: string;
  name: string;
  description: string;
  effect: PowerUpEffect;
}

export interface PowerUpEffect {
  type: 'damage' | 'mana_regen' | 'health' | 'speed' | 'range';
  value: number;
  isPercentage: boolean;
}

export interface WaveConfig {
  waveNumber: number;
  enemyCount: number;
  enemyHealth: number;
  enemySpeed: number;
  spawnDelay: number;
}
