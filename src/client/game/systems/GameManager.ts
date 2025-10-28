import {
  GameState,
  Wizard,
  WhiteWalker,
  Projectile,
  EntityType,
  Direction,
  GridPosition,
  TileType,
  PowerUp,
  WaveConfig,
} from '../../../shared/types/game.js';
import { MapGenerator } from './MapGenerator.js';

export class GameManager {
  private gameState: GameState;
  private entityIdCounter: number = 0;
  private lastUpdateTime: number = 0;
  private waveSpawnTimer: number = 0;
  private enemiesSpawned: number = 0;

  constructor() {
    this.gameState = this.initializeGame();
  }

  private initializeGame(): GameState {
    const mapGenerator = new MapGenerator(20, 20);
    const map = mapGenerator.generate();

    // Create wizard near town centre
    const wizardPosition = this.findNearbyEmptyTile(map, map.townCentrePosition);
    const wizard: Wizard = {
      id: this.generateEntityId(),
      type: EntityType.WIZARD,
      position: wizardPosition,
      direction: Direction.UP,
      health: 100,
      maxHealth: 100,
      speed: 2.0,
      isAlive: true,
      mana: 100,
      maxMana: 100,
      manaRegen: 8, // Quadrupled from 2 to 8
      fireballDamage: 25,
      fireballRange: 10,
    };

    return {
      map,
      entities: [wizard],
      wizard,
      stage: 1, // Changed from wave to stage
      score: 0,
      gameOver: false,
      victory: false,
      stageComplete: false,
      townCentreHealth: 100,
      maxTownCentreHealth: 100,
    };
  }

  private findNearbyEmptyTile(
    map: { width: number; height: number; tiles: number[][] },
    center: GridPosition
  ): GridPosition {
    for (let radius = 1; radius < 5; radius++) {
      for (let dr = -radius; dr <= radius; dr++) {
        for (let dc = -radius; dc <= radius; dc++) {
          const row = center.row + dr;
          const col = center.col + dc;
          if (row >= 0 && row < map.height && col >= 0 && col < map.width) {
            if (map.tiles?.[row]?.[col] === TileType.EMPTY) {
              return { row, col };
            }
          }
        }
      }
    }
    return center; // Fallback
  }

  private generateEntityId(): string {
    return `entity_${this.entityIdCounter++}`;
  }

  getGameState(): GameState {
    return { ...this.gameState };
  }

  update(deltaTime: number): void {
    if (this.gameState.gameOver) return;

    this.lastUpdateTime += deltaTime;

    // Update entities
    this.updateEntities(deltaTime);

    // Spawn enemies for current stage
    this.updateStageSpawning(deltaTime);

    // Check win/lose conditions
    this.checkGameConditions();

    // Regenerate mana
    this.updateWizardMana(deltaTime);
  }

  private updateEntities(deltaTime: number): void {
    const entitiesToRemove: string[] = [];

    this.gameState.entities.forEach((entity) => {
      if (!entity.isAlive) {
        entitiesToRemove.push(entity.id);
        return;
      }

      switch (entity.type) {
        case EntityType.WHITE_WALKER:
          this.updateWhiteWalker(entity as WhiteWalker, deltaTime);
          break;
        case EntityType.FIREBALL:
        case EntityType.FROST_BALL:
        case EntityType.ICE_SHARD:
          this.updateProjectile(entity as Projectile, deltaTime);
          break;
      }
    });

    // Remove dead entities
    this.gameState.entities = this.gameState.entities.filter(
      (entity) => !entitiesToRemove.includes(entity.id)
    );
  }

  private updateWhiteWalker(walker: WhiteWalker, deltaTime: number): void {
    // Mixed AI: sometimes target player, sometimes target town centre
    const wizard = this.gameState.wizard;
    const townCentre = this.gameState.map.townCentrePosition;
    
    // Decide target based on distance and random chance
    let target: GridPosition;
    const distanceToWizard = Math.abs(wizard.position.row - walker.position.row) + 
                            Math.abs(wizard.position.col - walker.position.col);
    const distanceToTown = Math.abs(townCentre.row - walker.position.row) + 
                          Math.abs(townCentre.col - walker.position.col);
    
    // 60% chance to target wizard if close, otherwise target town
    if (distanceToWizard < 8 && Math.random() < 0.6) {
      target = wizard.position;
    } else {
      target = townCentre;
    }
    
    walker.targetPosition = target;

    // Try to shoot at wizard if in range and cooldown is ready
    if (this.lastUpdateTime - walker.lastShotTime > walker.shootCooldown) {
      if (distanceToWizard <= walker.frostballRange && this.hasLineOfSight(walker.position, wizard.position)) {
        this.whiteWalkerShoot(walker);
        walker.lastShotTime = this.lastUpdateTime;
      }
    }

    // Move every interval based on speed
    if (this.lastUpdateTime % (1000 / walker.speed) < deltaTime) {
      const dx = target.col - walker.position.col;
      const dy = target.row - walker.position.row;
      
      let newPosition = { ...walker.position };

      // Add some randomness to movement (30% chance for random move)
      if (Math.random() < 0.3) {
        // Random movement
        const directions = [
          { row: -1, col: 0, dir: Direction.UP },
          { row: 1, col: 0, dir: Direction.DOWN },
          { row: 0, col: -1, dir: Direction.LEFT },
          { row: 0, col: 1, dir: Direction.RIGHT }
        ];
        const randomDir = directions[Math.floor(Math.random() * directions.length)]!;
        newPosition.row += randomDir.row;
        newPosition.col += randomDir.col;
        walker.direction = randomDir.dir;
      } else {
        // Move toward target
        if (Math.abs(dx) > Math.abs(dy)) {
          newPosition.col += dx > 0 ? 1 : -1;
          walker.direction = dx > 0 ? Direction.RIGHT : Direction.LEFT;
        } else if (dy !== 0) {
          newPosition.row += dy > 0 ? 1 : -1;
          walker.direction = dy > 0 ? Direction.DOWN : Direction.UP;
        }
      }

      // Check if movement is valid and not blocked
      if (this.isValidPosition(newPosition) && this.canMoveTo(newPosition)) {
        walker.position = newPosition;
      }

      // Check if reached town centre
      if (walker.position.row === townCentre.row && walker.position.col === townCentre.col) {
        this.gameState.townCentreHealth -= walker.damage || 10;
        walker.isAlive = false;
      }
      
      // Check if reached wizard (melee attack)
      if (walker.position.row === wizard.position.row && walker.position.col === wizard.position.col) {
        wizard.health -= walker.damage || 10;
        walker.isAlive = false; // Walker dies after melee attack
      }
    }
  }

  private updateProjectile(projectile: Projectile, deltaTime: number): void {
    // Move projectile every 100ms
    if (this.lastUpdateTime % 100 < deltaTime) {
      const newPosition = this.getNextPosition(projectile.position, projectile.direction);

      projectile.distanceTraveled++;

      // Check range
      if (projectile.distanceTraveled >= projectile.range) {
        projectile.isAlive = false;
        return;
      }

      // Check collision with walls
      const tileType = this.gameState.map.tiles?.[newPosition.row]?.[newPosition.col];
      const isWall = tileType === TileType.WALL || tileType === TileType.WALL_EASY || 
                     tileType === TileType.WALL_MEDIUM || tileType === TileType.WALL_HARD;
      
      if (!this.isValidPosition(newPosition) || isWall) {
        // Damage wall if it's a fireball
        if (projectile.type === EntityType.FIREBALL && isWall) {
          this.damageWall(newPosition);
        }

        projectile.isAlive = false;
        return;
      }

      projectile.position = newPosition;

      // Check collision with entities
      if (projectile.type === EntityType.FIREBALL) {
        // Fireball hits enemies
        const hitEnemy = this.gameState.entities.find(
          (entity) =>
            entity.type === EntityType.WHITE_WALKER &&
            entity.position.row === newPosition.row &&
            entity.position.col === newPosition.col &&
            entity.isAlive
        );

        if (hitEnemy) {
          hitEnemy.health -= projectile.damage;
          if (hitEnemy.health <= 0) {
            hitEnemy.isAlive = false;
            this.gameState.score += 10;
          }
          projectile.isAlive = false;
        }
      } else if (projectile.type === EntityType.FROST_BALL) {
        // Frost ball hits wizard
        const wizard = this.gameState.wizard;
        if (wizard.position.row === newPosition.row && wizard.position.col === newPosition.col) {
          wizard.health -= projectile.damage;
          projectile.isAlive = false;
        }
      }
    }
  }

  private updateStageSpawning(deltaTime: number): void {
    const stageConfig = this.getStageConfig(this.gameState.stage);

    if (this.enemiesSpawned < stageConfig.enemyCount) {
      this.waveSpawnTimer += deltaTime;

      if (this.waveSpawnTimer >= stageConfig.spawnDelay) {
        this.spawnWhiteWalker(stageConfig);
        this.enemiesSpawned++;
        this.waveSpawnTimer = 0;
      }
    }
  }

  private getStageConfig(stage: number): WaveConfig {
    return {
      waveNumber: stage,
      enemyCount: Math.min(3 + stage * 2, 15), // Fewer enemies per stage
      enemyHealth: 25 + stage * 3,
      enemySpeed: Math.min(1.0 + stage * 0.1, 1.8),
      spawnDelay: Math.max(3000 - stage * 150, 800), // Slower spawn rate
    };
  }

  private spawnWhiteWalker(config: WaveConfig): void {
    const spawnPositions = this.getEdgeSpawnPositions();
    if (spawnPositions.length === 0) return; // No valid spawn positions

    const spawnPos = spawnPositions[Math.floor(Math.random() * spawnPositions.length)]!;

    const walker: WhiteWalker = {
      id: this.generateEntityId(),
      type: EntityType.WHITE_WALKER,
      position: spawnPos,
      direction: Direction.DOWN,
      health: config.enemyHealth,
      maxHealth: config.enemyHealth,
      speed: config.enemySpeed,
      isAlive: true,
      damage: 10 + Math.floor(this.gameState.stage / 3),
      lastShotTime: 0,
      shootCooldown: 2000 + Math.random() * 1000, // 2-3 second cooldown
      frostballDamage: 15,
      frostballRange: 8,
    };

    this.gameState.entities.push(walker);
  }

  private getEdgeSpawnPositions(): GridPosition[] {
    const positions: GridPosition[] = [];
    const map = this.gameState.map;

    // Top and bottom edges
    for (let col = 0; col < map.width; col++) {
      if (map.tiles?.[0]?.[col] === TileType.EMPTY) {
        positions.push({ row: 0, col });
      }
      if (map.tiles?.[map.height - 1]?.[col] === TileType.EMPTY) {
        positions.push({ row: map.height - 1, col });
      }
    }

    // Left and right edges
    for (let row = 0; row < map.height; row++) {
      if (map.tiles?.[row]?.[0] === TileType.EMPTY) {
        positions.push({ row, col: 0 });
      }
      if (map.tiles?.[row]?.[map.width - 1] === TileType.EMPTY) {
        positions.push({ row, col: map.width - 1 });
      }
    }

    return positions;
  }

  private checkGameConditions(): void {
    // Check if town centre is destroyed
    if (this.gameState.townCentreHealth <= 0) {
      this.gameState.gameOver = true;
      return;
    }

    // Check if wizard is dead
    if (!this.gameState.wizard.isAlive) {
      this.gameState.gameOver = true;
      return;
    }

    // Check if stage is complete
    const aliveEnemies = this.gameState.entities.filter(
      (entity) => entity.type === EntityType.WHITE_WALKER && entity.isAlive
    );

    if (
      aliveEnemies.length === 0 &&
      this.enemiesSpawned >= this.getStageConfig(this.gameState.stage).enemyCount
    ) {
      this.completeStage();
    }
  }

  private completeStage(): void {
    this.gameState.stageComplete = true;
    this.gameState.score += 100 * this.gameState.stage;
  }

  nextStage(): void {
    this.gameState.stage++;
    this.generateNewStage();
  }

  private updateWizardMana(deltaTime: number): void {
    if (this.gameState.wizard.mana < this.gameState.wizard.maxMana) {
      this.gameState.wizard.mana = Math.min(
        this.gameState.wizard.maxMana,
        this.gameState.wizard.mana + (this.gameState.wizard.manaRegen * deltaTime) / 1000
      );
    }
  }

  // Player actions
  moveWizard(direction: Direction): boolean {
    const wizard = this.gameState.wizard;
    const newPosition = this.getNextPosition(wizard.position, direction);
    
    const tileType = this.gameState.map.tiles?.[newPosition.row]?.[newPosition.col];
    const isWall = tileType === TileType.WALL || tileType === TileType.WALL_EASY || 
                   tileType === TileType.WALL_MEDIUM || tileType === TileType.WALL_HARD;

    if (this.isValidPosition(newPosition) && !isWall && tileType !== TileType.WATER) {
      wizard.position = newPosition;
      wizard.direction = direction;
      return true;
    }

    wizard.direction = direction; // Still update direction for shooting
    return false;
  }

  private damageWall(position: GridPosition): void {
    const currentHealth = this.gameState.map.wallHealth[position.row]?.[position.col] || 0;
    const newHealth = currentHealth - 1;
    
    if (newHealth <= 0) {
      // Wall destroyed
      this.gameState.map.tiles[position.row]![position.col] = TileType.EMPTY;
      this.gameState.map.wallHealth[position.row]![position.col] = 0;
    } else {
      // Wall damaged but not destroyed
      this.gameState.map.wallHealth[position.row]![position.col] = newHealth;
    }
  }

  castFireball(): boolean {
    const wizard = this.gameState.wizard;
    const manaCost = 20;

    if (wizard.mana < manaCost) return false;

    wizard.mana -= manaCost;

    const projectile: Projectile = {
      id: this.generateEntityId(),
      type: EntityType.FIREBALL,
      position: { ...wizard.position },
      direction: wizard.direction,
      health: 1,
      maxHealth: 1,
      speed: 5,
      isAlive: true,
      damage: wizard.fireballDamage,
      range: wizard.fireballRange,
      distanceTraveled: 0,
      ownerId: wizard.id,
    };

    this.gameState.entities.push(projectile);
    return true;
  }

  private getNextPosition(position: GridPosition, direction: Direction): GridPosition {
    const newPos = { ...position };

    switch (direction) {
      case Direction.UP:
        newPos.row--;
        break;
      case Direction.RIGHT:
        newPos.col++;
        break;
      case Direction.DOWN:
        newPos.row++;
        break;
      case Direction.LEFT:
        newPos.col--;
        break;
    }

    return newPos;
  }

  private isValidPosition(position: GridPosition): boolean {
    return (
      position.row >= 0 &&
      position.row < this.gameState.map.height &&
      position.col >= 0 &&
      position.col < this.gameState.map.width
    );
  }

  generatePowerUps(): PowerUp[] {
    const powerUps: PowerUp[] = [
      {
        id: 'damage_boost',
        name: 'Flame Mastery',
        description: '+25% Fireball Damage',
        effect: { type: 'damage', value: 25, isPercentage: true },
      },
      {
        id: 'mana_regen',
        name: 'Arcane Flow',
        description: '+50% Mana Regeneration',
        effect: { type: 'mana_regen', value: 50, isPercentage: true },
      },
      {
        id: 'health_boost',
        name: 'Vitality',
        description: '+20 Max Health',
        effect: { type: 'health', value: 20, isPercentage: false },
      },
    ];

    // Return 3 random power-ups
    return powerUps.sort(() => Math.random() - 0.5).slice(0, 3);
  }

  applyPowerUp(powerUpId: string): void {
    const wizard = this.gameState.wizard;

    switch (powerUpId) {
      case 'damage_boost':
        wizard.fireballDamage = Math.floor(wizard.fireballDamage * 1.25);
        break;
      case 'mana_regen':
        wizard.manaRegen = Math.floor(wizard.manaRegen * 1.5);
        break;
      case 'health_boost':
        wizard.maxHealth += 20;
        wizard.health = Math.min(wizard.health + 20, wizard.maxHealth);
        break;
    }
  }

  private whiteWalkerShoot(walker: WhiteWalker): void {
    // Calculate direction to wizard
    const wizard = this.gameState.wizard;
    const dx = wizard.position.col - walker.position.col;
    const dy = wizard.position.row - walker.position.row;
    
    let direction: Direction;
    if (Math.abs(dx) > Math.abs(dy)) {
      direction = dx > 0 ? Direction.RIGHT : Direction.LEFT;
    } else {
      direction = dy > 0 ? Direction.DOWN : Direction.UP;
    }
    
    walker.direction = direction; // Face the target

    const frostball: Projectile = {
      id: this.generateEntityId(),
      type: EntityType.FROST_BALL,
      position: { ...walker.position },
      direction: direction,
      health: 1,
      maxHealth: 1,
      speed: 4,
      isAlive: true,
      damage: walker.frostballDamage,
      range: walker.frostballRange,
      distanceTraveled: 0,
      ownerId: walker.id
    };

    this.gameState.entities.push(frostball);
  }

  private hasLineOfSight(from: GridPosition, to: GridPosition): boolean {
    // Simple line of sight check - no walls directly between positions
    const dx = Math.abs(to.col - from.col);
    const dy = Math.abs(to.row - from.row);
    
    // Only shoot if roughly aligned (horizontal or vertical)
    return dx <= 1 || dy <= 1;
  }

  private canMoveTo(position: GridPosition): boolean {
    if (!this.isValidPosition(position)) return false;
    
    const tileType = this.gameState.map.tiles?.[position.row]?.[position.col];
    const isWall = tileType === TileType.WALL || tileType === TileType.WALL_EASY || 
                   tileType === TileType.WALL_MEDIUM || tileType === TileType.WALL_HARD;
    
    return !isWall && tileType !== TileType.WATER && tileType !== TileType.TOWN_CENTRE;
  }

  // Generate new map for next stage
  generateNewStage(): void {
    const mapGenerator = new MapGenerator(20, 20);
    this.gameState.map = mapGenerator.generate();
    
    // Reset wizard position near town centre
    const wizardPosition = this.findNearbyEmptyTile(this.gameState.map, this.gameState.map.townCentrePosition);
    this.gameState.wizard.position = wizardPosition;
    
    // Clear all entities except wizard
    this.gameState.entities = [this.gameState.wizard];
    
    // Reset stage variables
    this.enemiesSpawned = 0;
    this.waveSpawnTimer = 0;
    this.gameState.stageComplete = false;
    this.gameState.townCentreHealth = this.gameState.maxTownCentreHealth;
  }
}
