import { GameMap, TileType, GridPosition } from '../../../shared/types/game.js';

export class MapGenerator {
  private width: number;
  private height: number;

  constructor(width: number = 20, height: number = 20, _seed?: string) {
    this.width = width;
    this.height = height;
  }

  generate(): GameMap {
    // Initialize map with walls
    const tiles: TileType[][] = Array(this.height)
      .fill(null)
      .map(() => Array(this.width).fill(TileType.WALL));

    // Initialize wall health tracking
    const wallHealth: number[][] = Array(this.height)
      .fill(null)
      .map(() => Array(this.width).fill(0));

    // Place town centre at the bottom center (traditional Battle City style)
    const townCentrePosition: GridPosition = {
      row: this.height - 2, // Near bottom of map
      col: Math.floor(this.width / 2),
    };
    tiles[townCentrePosition.row]![townCentrePosition.col] = TileType.TOWN_CENTRE;

    // Create open areas around town centre
    this.createOpenArea(tiles, townCentrePosition, 3);

    // Use random walker to carve open paths (Battle City style)
    this.carvePathsWithRandomWalker(tiles, townCentrePosition);

    // Use cellular automata to create organic structure
    this.applyCellularAutomata(tiles, 2);

    // Ensure paths from edges to town centre
    this.ensurePathsToCenter(tiles, townCentrePosition);

    // Add varied wall types with different health
    this.addWallVariations(tiles, wallHealth);

    // Add water obstacles
    this.addWaterObstacles(tiles);

    // Ensure town centre area remains clear
    this.clearAroundTownCentre(tiles, townCentrePosition);

    return {
      width: this.width,
      height: this.height,
      tiles,
      wallHealth,
      townCentrePosition,
    };
  }

  private createOpenArea(tiles: TileType[][], center: GridPosition, radius: number): void {
    for (
      let row = Math.max(0, center.row - radius);
      row <= Math.min(this.height - 1, center.row + radius);
      row++
    ) {
      for (
        let col = Math.max(0, center.col - radius);
        col <= Math.min(this.width - 1, center.col + radius);
        col++
      ) {
        const distance = Math.abs(row - center.row) + Math.abs(col - center.col);
        if (distance <= radius && tiles[row]?.[col] !== TileType.TOWN_CENTRE) {
          tiles[row]![col] = TileType.EMPTY;
        }
      }
    }
  }

  private applyCellularAutomata(tiles: TileType[][], iterations: number): void {
    for (let i = 0; i < iterations; i++) {
      const newTiles = tiles.map((row) => [...row]);

      for (let row = 1; row < this.height - 1; row++) {
        for (let col = 1; col < this.width - 1; col++) {
          if (tiles[row]?.[col] === TileType.TOWN_CENTRE) continue;

          const wallCount = this.countNeighbors(tiles, row, col, TileType.WALL);

          if (wallCount >= 4) {
            newTiles[row]![col] = TileType.WALL;
          } else if (wallCount <= 2) {
            newTiles[row]![col] = TileType.EMPTY;
          }
        }
      }

      // Copy back
      for (let row = 0; row < this.height; row++) {
        for (let col = 0; col < this.width; col++) {
          tiles[row]![col] = newTiles[row]![col]!;
        }
      }
    }
  }

  private countNeighbors(
    tiles: TileType[][],
    row: number,
    col: number,
    tileType: TileType
  ): number {
    let count = 0;
    for (let dr = -1; dr <= 1; dr++) {
      for (let dc = -1; dc <= 1; dc++) {
        if (dr === 0 && dc === 0) continue;
        const newRow = row + dr;
        const newCol = col + dc;
        if (newRow >= 0 && newRow < this.height && newCol >= 0 && newCol < this.width) {
          if (tiles[newRow]?.[newCol] === tileType) count++;
        } else {
          count++; // Treat out-of-bounds as walls
        }
      }
    }
    return count;
  }

  private ensurePathsToCenter(tiles: TileType[][], center: GridPosition): void {
    // Create paths from each edge to center using simple pathfinding
    const edges = [
      { row: 0, col: Math.floor(this.width / 2) }, // Top
      { row: this.height - 1, col: Math.floor(this.width / 2) }, // Bottom
      { row: Math.floor(this.height / 2), col: 0 }, // Left
      { row: Math.floor(this.height / 2), col: this.width - 1 }, // Right
    ];

    edges.forEach((edge) => {
      this.createPath(tiles, edge, center);
    });
  }

  private createPath(tiles: TileType[][], start: GridPosition, end: GridPosition): void {
    const current = { ...start };

    while (current.row !== end.row || current.col !== end.col) {
      if (tiles[current.row]?.[current.col] !== TileType.TOWN_CENTRE) {
        tiles[current.row]![current.col] = TileType.EMPTY;
      }

      // Move towards target
      if (current.row < end.row) current.row++;
      else if (current.row > end.row) current.row--;
      else if (current.col < end.col) current.col++;
      else if (current.col > end.col) current.col--;
    }
  }

  private addWaterObstacles(tiles: TileType[][]): void {
    const waterCount = Math.floor(this.width * this.height * 0.05); // 5% water

    for (let i = 0; i < waterCount; i++) {
      const row = Math.floor(Math.random() * this.height);
      const col = Math.floor(Math.random() * this.width);

      if (tiles[row]?.[col] === TileType.EMPTY) {
        tiles[row]![col] = TileType.WATER;
      }
    }
  }

  private addWallVariations(tiles: TileType[][], wallHealth: number[][]): void {
    for (let row = 0; row < this.height; row++) {
      for (let col = 0; col < this.width; col++) {
        if (tiles[row]?.[col] === TileType.WALL) {
          const rand = Math.random();
          
          if (rand < 0.5) {
            // 50% Easy walls (1 hit)
            tiles[row]![col] = TileType.WALL_EASY;
            wallHealth[row]![col] = 1;
          } else if (rand < 0.8) {
            // 30% Medium walls (2 hits)
            tiles[row]![col] = TileType.WALL_MEDIUM;
            wallHealth[row]![col] = 2;
          } else {
            // 20% Hard walls (3 hits)
            tiles[row]![col] = TileType.WALL_HARD;
            wallHealth[row]![col] = 3;
          }
        }
      }
    }
  }

  private carvePathsWithRandomWalker(tiles: TileType[][], center: GridPosition): void {
    // Create multiple random walkers to carve paths
    const numWalkers = 8;
    
    for (let w = 0; w < numWalkers; w++) {
      // Start walker from random edge position
      let walker = this.getRandomEdgePosition();
      const steps = Math.floor(Math.random() * 50) + 30; // 30-80 steps
      
      for (let step = 0; step < steps; step++) {
        // Carve current position
        if (tiles[walker.row]?.[walker.col] === TileType.WALL) {
          tiles[walker.row]![walker.col] = TileType.EMPTY;
        }
        
        // Move walker randomly, with bias toward town centre
        const directions = [
          { row: -1, col: 0 }, // Up
          { row: 1, col: 0 },  // Down
          { row: 0, col: -1 }, // Left
          { row: 0, col: 1 }   // Right
        ];
        
        // Add bias toward town centre
        const dx = center.col - walker.col;
        const dy = center.row - walker.row;
        
        let nextMove;
        if (Math.random() < 0.3) { // 30% chance to move toward center
          if (Math.abs(dx) > Math.abs(dy)) {
            nextMove = dx > 0 ? directions[3] : directions[2]; // Right or Left
          } else {
            nextMove = dy > 0 ? directions[1] : directions[0]; // Down or Up
          }
        } else {
          // Random movement
          nextMove = directions[Math.floor(Math.random() * directions.length)];
        }
        
        const newRow = walker.row + nextMove.row;
        const newCol = walker.col + nextMove.col;
        
        // Keep walker in bounds
        if (newRow >= 1 && newRow < this.height - 1 && 
            newCol >= 1 && newCol < this.width - 1) {
          walker = { row: newRow, col: newCol };
        }
      }
    }
  }

  private getRandomEdgePosition(): GridPosition {
    const edges = [
      // Top edge
      ...Array.from({ length: this.width - 2 }, (_, i) => ({ row: 1, col: i + 1 })),
      // Bottom edge (avoid town centre area)
      ...Array.from({ length: this.width - 6 }, (_, i) => ({ row: this.height - 2, col: i + 1 })),
      // Left edge
      ...Array.from({ length: this.height - 2 }, (_, i) => ({ row: i + 1, col: 1 })),
      // Right edge
      ...Array.from({ length: this.height - 2 }, (_, i) => ({ row: i + 1, col: this.width - 2 }))
    ];
    
    return edges[Math.floor(Math.random() * edges.length)]!;
  }

  private clearAroundTownCentre(tiles: TileType[][], center: GridPosition): void {
    // Clear larger area around town centre for better access
    for (let dr = -2; dr <= 1; dr++) {
      for (let dc = -2; dc <= 2; dc++) {
        const row = center.row + dr;
        const col = center.col + dc;
        if (row >= 0 && row < this.height && col >= 0 && col < this.width) {
          if (tiles[row]?.[col] !== TileType.TOWN_CENTRE) {
            tiles[row]![col] = TileType.EMPTY;
          }
        }
      }
    }
  }
}
