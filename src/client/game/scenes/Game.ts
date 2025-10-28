import { Scene } from 'phaser';
import * as Phaser from 'phaser';
import { GameManager } from '../systems/GameManager.js';
import { TileType, EntityType, Direction } from '../../../shared/types/game.js';

export class Game extends Scene {
  private gameManager!: GameManager;
  private tileSize: number = 32;
  private mapContainer!: Phaser.GameObjects.Container;
  private uiContainer!: Phaser.GameObjects.Container;
  private cursors!: Phaser.Types.Input.Keyboard.CursorKeys;
  private wasdKeys!: Record<string, Phaser.Input.Keyboard.Key>;
  private spaceKey!: Phaser.Input.Keyboard.Key;
  private lastMoveTime: number = 0;
  private moveDelay: number = 200; // ms between moves
  private gameObjects: Map<string, Phaser.GameObjects.GameObject> = new Map();

  constructor() {
    super('Game');
  }

  init(): void {
    this.gameManager = new GameManager();
    this.gameObjects.clear();
  }

  create() {
    this.setupInput();
    this.createContainers();
    this.createUI();
    this.renderGame();

    // Re-calculate positions whenever the game canvas is resized
    this.scale.on('resize', () => this.refreshLayout());
    this.refreshLayout();
  }

  private setupInput(): void {
    this.cursors = this.input.keyboard!.createCursorKeys();
    this.wasdKeys = this.input.keyboard!.addKeys('W,S,A,D') as Record<
      string,
      Phaser.Input.Keyboard.Key
    >;
    this.spaceKey = this.input.keyboard!.addKey(Phaser.Input.Keyboard.KeyCodes.SPACE);
  }

  private createContainers(): void {
    this.mapContainer = this.add.container(0, 0);
    this.uiContainer = this.add.container(0, 0);
  }

  private createUI(): void {
    const { width, height } = this.scale;
    const isMobile = width < 768;

    // Determine UI layout based on screen size
    const uiPadding = isMobile ? 10 : 20;
    const barWidth = isMobile ? 150 : 200;
    const barHeight = isMobile ? 16 : 20;

    // Health bar background
    const healthBg = this.add
      .rectangle(uiPadding, uiPadding, barWidth, barHeight, 0x000000)
      .setOrigin(0, 0);
    this.uiContainer.add(healthBg);

    // Mana bar background
    const manaBg = this.add
      .rectangle(uiPadding, uiPadding + barHeight + 5, barWidth, barHeight, 0x000000)
      .setOrigin(0, 0);
    this.uiContainer.add(manaBg);

    // Town Centre health background
    const townBg = this.add
      .rectangle(uiPadding, uiPadding + (barHeight + 5) * 2, barWidth, barHeight, 0x000000)
      .setOrigin(0, 0);
    this.uiContainer.add(townBg);

    // Health label
    const healthLabel = this.add
      .text(uiPadding, uiPadding - 15, 'Health', {
        fontSize: '12px',
        color: '#ffffff',
      })
      .setOrigin(0, 0);
    this.uiContainer.add(healthLabel);

    // Mana label
    const manaLabel = this.add
      .text(uiPadding, uiPadding + barHeight + 5 - 15, 'Mana', {
        fontSize: '12px',
        color: '#ffffff',
      })
      .setOrigin(0, 0);
    this.uiContainer.add(manaLabel);

    // Town label
    const townLabel = this.add
      .text(uiPadding, uiPadding + (barHeight + 5) * 2 - 15, 'Town Centre', {
        fontSize: '12px',
        color: '#ffffff',
      })
      .setOrigin(0, 0);
    this.uiContainer.add(townLabel);

    // Wave and score text (positioned based on screen size)
    const fontSize = isMobile ? '18px' : '24px';
    const rightPadding = isMobile ? 10 : 20;

    const stageText = this.add
      .text(width - rightPadding, uiPadding, 'Stage: 1', {
        fontSize: fontSize,
        color: '#ffffff',
        stroke: '#000000',
        strokeThickness: 2,
      })
      .setOrigin(1, 0);
    this.uiContainer.add(stageText);

    const scoreText = this.add
      .text(width - rightPadding, uiPadding + 30, 'Score: 0', {
        fontSize: fontSize,
        color: '#ffffff',
        stroke: '#000000',
        strokeThickness: 2,
      })
      .setOrigin(1, 0);
    this.uiContainer.add(scoreText);

    // Instructions at bottom
    const instructionFontSize = isMobile ? '14px' : '18px';
    const instructions = this.add
      .text(width / 2, height - 20, 'WASD/Arrows: Move | SPACE: Cast Fireball', {
        fontSize: instructionFontSize,
        color: '#ffffff',
        stroke: '#000000',
        strokeThickness: 2,
        align: 'center',
      })
      .setOrigin(0.5, 1);
    this.uiContainer.add(instructions);
  }

  override update(time: number, delta: number): void {
    if (!this.gameManager) return;

    this.handleInput(time);
    this.gameManager.update(delta);
    this.renderGame();
    this.updateUI();

    // Check game over or stage complete
    const gameState = this.gameManager.getGameState();
    if (gameState.gameOver) {
      this.scene.start('GameOver', { score: gameState.score, stage: gameState.stage });
    } else if (gameState.stageComplete) {
      this.scene.start('StageComplete', { 
        score: gameState.score, 
        stage: gameState.stage,
        gameManager: this.gameManager 
      });
    }
  }

  private handleInput(time: number): void {
    if (time - this.lastMoveTime < this.moveDelay) return;

    let direction: Direction | null = null;

    // Movement input
    if (this.cursors.up.isDown || this.wasdKeys['W']?.isDown) {
      direction = Direction.UP;
    } else if (this.cursors.down.isDown || this.wasdKeys['S']?.isDown) {
      direction = Direction.DOWN;
    } else if (this.cursors.left.isDown || this.wasdKeys['A']?.isDown) {
      direction = Direction.LEFT;
    } else if (this.cursors.right.isDown || this.wasdKeys['D']?.isDown) {
      direction = Direction.RIGHT;
    }

    if (direction !== null) {
      this.gameManager.moveWizard(direction);
      this.lastMoveTime = time;
    }

    // Spell casting
    if (Phaser.Input.Keyboard.JustDown(this.spaceKey)) {
      this.gameManager.castFireball();
    }
  }

  private renderGame(): void {
    const gameState = this.gameManager.getGameState();

    // Clear existing game objects
    this.mapContainer.removeAll(true);
    this.gameObjects.clear();

    // Render map
    this.renderMap(gameState.map);

    // Render entities
    gameState.entities.forEach((entity) => {
      if (entity.isAlive) {
        this.renderEntity(entity);
      }
    });
  }

  private renderMap(map: {
    width: number;
    height: number;
    tiles: number[][];
    wallHealth: number[][];
  }): void {
    for (let row = 0; row < map.height; row++) {
      for (let col = 0; col < map.width; col++) {
        const x = col * this.tileSize;
        const y = row * this.tileSize;
        const tileType = map.tiles[row]?.[col];
        const wallHealth = map.wallHealth?.[row]?.[col] || 0;

        let color = 0x222222; // Default empty

        switch (tileType) {
          case TileType.WALL:
            color = 0x8b4513; // Brown for basic walls
            break;
          case TileType.WALL_EASY:
            color = 0xa0522d; // Light brown for easy walls (1 hit)
            break;
          case TileType.WALL_MEDIUM:
            color = 0x8b4513; // Medium brown for medium walls (2 hits)
            break;
          case TileType.WALL_HARD:
            color = 0x654321; // Dark brown for hard walls (3 hits)
            break;
          case TileType.WATER:
            color = 0x4169e1; // Blue for water
            break;
          case TileType.TOWN_CENTRE:
            color = 0xffd700; // Gold for town centre
            break;
          case TileType.EMPTY:
            color = 0x333333; // Dark gray for walkable
            break;
        }

        const tile = this.add
          .rectangle(x, y, this.tileSize - 1, this.tileSize - 1, color)
          .setOrigin(0, 0);
        this.mapContainer.add(tile);

        // Add visual variations for walls based on health and type
        if (
          tileType === TileType.WALL_EASY ||
          tileType === TileType.WALL_MEDIUM ||
          tileType === TileType.WALL_HARD
        ) {
          this.addWallDetails(x, y, tileType, wallHealth);
        }

        // Add glow effect for town centre
        if (tileType === TileType.TOWN_CENTRE) {
          const glow = this.add.circle(
            x + this.tileSize / 2,
            y + this.tileSize / 2,
            this.tileSize / 3,
            0xffffff,
            0.3
          );
          this.mapContainer.add(glow);
        }
      }
    }
  }

  private addWallDetails(x: number, y: number, wallType: TileType, health: number): void {
    const centerX = x + this.tileSize / 2;
    const centerY = y + this.tileSize / 2;
    const size = this.tileSize;

    // Add visual patterns based on wall type
    switch (wallType) {
      case TileType.WALL_EASY: {
        // Simple brick pattern - single line
        const line = this.add.rectangle(centerX, centerY, size * 0.8, 2, 0x000000);
        this.mapContainer.add(line);
        break;
      }
      case TileType.WALL_MEDIUM: {
        // Double brick pattern - two lines
        const line1 = this.add.rectangle(centerX, centerY - 4, size * 0.8, 2, 0x000000);
        const line2 = this.add.rectangle(centerX, centerY + 4, size * 0.8, 2, 0x000000);
        this.mapContainer.add(line1);
        this.mapContainer.add(line2);
        break;
      }
      case TileType.WALL_HARD: {
        // Triple brick pattern - three lines with cross
        const line1 = this.add.rectangle(centerX, centerY - 6, size * 0.8, 2, 0x000000);
        const line2 = this.add.rectangle(centerX, centerY, size * 0.8, 2, 0x000000);
        const line3 = this.add.rectangle(centerX, centerY + 6, size * 0.8, 2, 0x000000);
        const vLine = this.add.rectangle(centerX, centerY, 2, size * 0.8, 0x000000);
        this.mapContainer.add(line1);
        this.mapContainer.add(line2);
        this.mapContainer.add(line3);
        this.mapContainer.add(vLine);
        break;
      }
    }

    // Add damage indicators (cracks) based on remaining health
    const maxHealth =
      wallType === TileType.WALL_EASY ? 1 : wallType === TileType.WALL_MEDIUM ? 2 : 3;
    const damageLevel = maxHealth - health;

    if (damageLevel > 0) {
      // Add crack effects
      for (let i = 0; i < damageLevel; i++) {
        const crackX = centerX + (Math.random() - 0.5) * size * 0.6;
        const crackY = centerY + (Math.random() - 0.5) * size * 0.6;
        const crack = this.add.circle(crackX, crackY, 1, 0x000000);
        this.mapContainer.add(crack);
      }
    }
  }

  private renderEntity(entity: {
    id: string;
    type: string;
    position: { col: number; row: number };
    health: number;
    maxHealth: number;
  }): void {
    const x = entity.position.col * this.tileSize + this.tileSize / 2;
    const y = entity.position.row * this.tileSize + this.tileSize / 2;

    let sprite: Phaser.GameObjects.GameObject;

    switch (entity.type) {
      case EntityType.WIZARD: {
        sprite = this.add.circle(x, y, this.tileSize / 3, 0x4169e1); // Blue wizard
        // Add staff indicator
        const staff = this.add.rectangle(x, y - this.tileSize / 4, 2, this.tileSize / 2, 0x8b4513);
        this.mapContainer.add(staff);
        break;
      }

      case EntityType.WHITE_WALKER: {
        sprite = this.add.circle(x, y, this.tileSize / 3, 0xc0c0c0); // Silver/gray enemy
        break;
      }

      case EntityType.FIREBALL: {
        sprite = this.add.circle(x, y, this.tileSize / 6, 0xff4500); // Orange fireball
        // Add flame effect
        const flame = this.add.circle(x, y, this.tileSize / 4, 0xff6347, 0.5);
        this.mapContainer.add(flame);
        break;
      }

      case EntityType.FROST_BALL: {
        sprite = this.add.circle(x, y, this.tileSize / 6, 0x87ceeb); // Light blue frost ball
        // Add frost effect
        const frost = this.add.circle(x, y, this.tileSize / 4, 0xb0e0e6, 0.5);
        this.mapContainer.add(frost);
        break;
      }

      default:
        sprite = this.add.circle(x, y, this.tileSize / 4, 0xffffff);
    }

    this.mapContainer.add(sprite);
    this.gameObjects.set(entity.id, sprite);

    // Add health bar for entities with health
    if (entity.health < entity.maxHealth && entity.type !== EntityType.FIREBALL) {
      const healthPercent = entity.health / entity.maxHealth;
      const barWidth = this.tileSize - 4;
      const barHeight = 4;

      const healthBg = this.add.rectangle(
        x,
        y - this.tileSize / 2 - 8,
        barWidth,
        barHeight,
        0x000000
      );
      const healthBar = this.add.rectangle(
        x - barWidth / 2 + (barWidth * healthPercent) / 2,
        y - this.tileSize / 2 - 8,
        barWidth * healthPercent,
        barHeight,
        0xff0000
      );

      this.mapContainer.add(healthBg);
      this.mapContainer.add(healthBar);
    }
  }

  private updateUI(): void {
    const gameState = this.gameManager.getGameState();
    const wizard = gameState.wizard;
    const { width } = this.scale;
    const isMobile = width < 768;
    const barWidth = isMobile ? 150 : 200;

    // Update health bar
    const healthPercent = wizard.health / wizard.maxHealth;
    const healthBar = this.uiContainer.list[0] as Phaser.GameObjects.Rectangle;
    if (healthBar) {
      healthBar.fillColor =
        healthPercent > 0.5 ? 0x00ff00 : healthPercent > 0.25 ? 0xffff00 : 0xff0000;
      healthBar.width = barWidth * healthPercent;
    }

    // Update mana bar
    const manaPercent = wizard.mana / wizard.maxMana;
    const manaBar = this.uiContainer.list[1] as Phaser.GameObjects.Rectangle;
    if (manaBar) {
      manaBar.fillColor = 0x0000ff;
      manaBar.width = barWidth * manaPercent;
    }

    // Update town centre health
    const townPercent = gameState.townCentreHealth / gameState.maxTownCentreHealth;
    const townBar = this.uiContainer.list[2] as Phaser.GameObjects.Rectangle;
    if (townBar) {
      townBar.fillColor = townPercent > 0.5 ? 0xffd700 : townPercent > 0.25 ? 0xffa500 : 0xff4500;
      townBar.width = barWidth * townPercent;
    }

    // Update stage and score text (adjusted indices for new UI structure)
    const stageText = this.uiContainer.list[7] as Phaser.GameObjects.Text;
    if (stageText) {
      stageText.setText(`Stage: ${gameState.stage}`);
    }

    const scoreText = this.uiContainer.list[8] as Phaser.GameObjects.Text;
    if (scoreText) {
      scoreText.setText(`Score: ${gameState.score}`);
    }
  }

  private refreshLayout(): void {
    const { width, height } = this.scale;
    const isMobile = width < 768;

    // Resize camera to new viewport
    this.cameras.resize(width, height);

    // Center the map with better responsive positioning
    const gameState = this.gameManager?.getGameState();
    if (gameState) {
      const mapWidth = gameState.map.width * this.tileSize;
      const mapHeight = gameState.map.height * this.tileSize;

      // Calculate available space for the map
      const uiHeight = isMobile ? 120 : 140; // Space for UI elements
      const availableHeight = height - uiHeight;
      const availableWidth = width - (isMobile ? 20 : 40);

      // Scale map if needed to fit screen
      let scale = 1;
      if (mapWidth > availableWidth || mapHeight > availableHeight) {
        scale = Math.min(availableWidth / mapWidth, availableHeight / mapHeight);
        this.mapContainer.setScale(scale);
      } else {
        this.mapContainer.setScale(1);
      }

      // Center the scaled map
      const scaledMapWidth = mapWidth * scale;
      const scaledMapHeight = mapHeight * scale;

      this.mapContainer.setPosition(
        (width - scaledMapWidth) / 2,
        (height - scaledMapHeight) / 2 + (isMobile ? 30 : 20)
      );
    }

    // Update UI positions responsively
    if (this.uiContainer && this.uiContainer.list.length > 0) {
      const uiPadding = isMobile ? 10 : 20;
      const rightPadding = isMobile ? 10 : 20;

      // Update right-side UI elements (stage and score)
      const stageText = this.uiContainer.list[7] as Phaser.GameObjects.Text; // Adjusted index
      const scoreText = this.uiContainer.list[8] as Phaser.GameObjects.Text;
      const instructions = this.uiContainer.list[9] as Phaser.GameObjects.Text;

      if (stageText) stageText.setPosition(width - rightPadding, uiPadding);
      if (scoreText) scoreText.setPosition(width - rightPadding, uiPadding + 30);
      if (instructions) instructions.setPosition(width / 2, height - 20);
    }
  }
}
