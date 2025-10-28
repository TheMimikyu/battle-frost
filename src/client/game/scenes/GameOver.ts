import { Scene } from 'phaser';
import * as Phaser from 'phaser';

export class GameOver extends Scene {
  camera: Phaser.Cameras.Scene2D.Camera;
  background: Phaser.GameObjects.Image;
  gameover_text: Phaser.GameObjects.Text;
  score_text: Phaser.GameObjects.Text;
  wave_text: Phaser.GameObjects.Text;
  restart_text: Phaser.GameObjects.Text;

  constructor() {
    super('GameOver');
  }

  create(data: { score?: number; stage?: number } = {}) {
    // Configure camera with dark blue background
    this.camera = this.cameras.main;
    this.camera.setBackgroundColor(0x001122);

    // Background – create once, full-screen
    this.background = this.add.image(0, 0, 'background').setOrigin(0).setAlpha(0.3);

    // "Game Over" text – created once and scaled responsively
    this.gameover_text = this.add
      .text(0, 0, 'The Town Has Fallen', {
        fontFamily: 'Arial Black',
        fontSize: '48px',
        color: '#FF6B6B',
        stroke: '#000000',
        strokeThickness: 6,
        align: 'center',
      })
      .setOrigin(0.5);

    // Score display
    this.score_text = this.add
      .text(0, 0, `Final Score: ${data.score || 0}`, {
        fontFamily: 'Arial Black',
        fontSize: '32px',
        color: '#FFD700',
        stroke: '#000000',
        strokeThickness: 4,
        align: 'center',
      })
      .setOrigin(0.5);

    // Stage display
    this.wave_text = this.add
      .text(0, 0, `Stages Completed: ${data.stage || 1}`, {
        fontFamily: 'Arial Black',
        fontSize: '32px',
        color: '#87CEEB',
        stroke: '#000000',
        strokeThickness: 4,
        align: 'center',
      })
      .setOrigin(0.5);

    // Restart instruction
    this.restart_text = this.add
      .text(0, 0, 'Click to Return to Main Menu', {
        fontFamily: 'Arial Black',
        fontSize: '24px',
        color: '#FFFFFF',
        stroke: '#000000',
        strokeThickness: 3,
        align: 'center',
      })
      .setOrigin(0.5);

    // Initial responsive layout
    this.updateLayout(this.scale.width, this.scale.height);

    // Update layout on canvas resize / orientation change
    this.scale.on('resize', (gameSize: Phaser.Structs.Size) => {
      const { width, height } = gameSize;
      this.updateLayout(width, height);
    });

    // Return to Main Menu on tap / click
    this.input.once('pointerdown', () => {
      this.scene.start('MainMenu');
    });
  }

  private updateLayout(width: number, height: number): void {
    // Resize camera viewport to prevent black bars
    this.cameras.resize(width, height);

    // Stretch background to fill entire screen
    if (this.background) {
      this.background.setDisplaySize(width, height);
    }

    // Compute scale factor (never enlarge above 1×)
    const scaleFactor = Math.min(Math.min(width / 1024, height / 768), 1);

    // Centre and scale all text elements
    if (this.gameover_text) {
      this.gameover_text.setPosition(width / 2, height * 0.3);
      this.gameover_text.setScale(scaleFactor);
    }

    if (this.score_text) {
      this.score_text.setPosition(width / 2, height * 0.45);
      this.score_text.setScale(scaleFactor);
    }

    if (this.wave_text) {
      this.wave_text.setPosition(width / 2, height * 0.55);
      this.wave_text.setScale(scaleFactor);
    }

    if (this.restart_text) {
      this.restart_text.setPosition(width / 2, height * 0.75);
      this.restart_text.setScale(scaleFactor);
    }
  }
}
