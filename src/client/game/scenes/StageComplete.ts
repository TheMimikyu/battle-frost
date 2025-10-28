import { Scene } from 'phaser';
import * as Phaser from 'phaser';
import { GameManager } from '../systems/GameManager.js';

export class StageComplete extends Scene {
  private gameManager!: GameManager;
  private score: number = 0;
  private stage: number = 1;

  constructor() {
    super('StageComplete');
  }

  init(data: { score: number; stage: number; gameManager: GameManager }): void {
    this.gameManager = data.gameManager;
    this.score = data.score;
    this.stage = data.stage;
  }

  create(): void {
    const { width, height } = this.scale;

    // Dark blue background
    this.cameras.main.setBackgroundColor('#001122');

    // Stage complete title
    this.add
      .text(width / 2, height * 0.25, 'Stage Complete!', {
        fontFamily: 'Arial Black',
        fontSize: '48px',
        color: '#87CEEB',
        stroke: '#000080',
        strokeThickness: 6,
        align: 'center',
      })
      .setOrigin(0.5);

    // Score display
    this.add
      .text(width / 2, height * 0.4, `Score: ${this.score}`, {
        fontFamily: 'Arial Black',
        fontSize: '32px',
        color: '#FFD700',
        stroke: '#000000',
        strokeThickness: 4,
        align: 'center',
      })
      .setOrigin(0.5);

    // Stage display
    this.add
      .text(width / 2, height * 0.5, `Stage ${this.stage} Cleared!`, {
        fontFamily: 'Arial Black',
        fontSize: '32px',
        color: '#87CEEB',
        stroke: '#000000',
        strokeThickness: 4,
        align: 'center',
      })
      .setOrigin(0.5);

    // Continue button
    const continueButton = this.add
      .text(width / 2, height * 0.65, 'Continue to Next Stage', {
        fontFamily: 'Arial Black',
        fontSize: '24px',
        color: '#00FF00',
        stroke: '#000000',
        strokeThickness: 3,
        align: 'center',
      })
      .setOrigin(0.5)
      .setInteractive({ useHandCursor: true })
      .on('pointerover', () => {
        continueButton.setColor('#00FF88');
      })
      .on('pointerout', () => {
        continueButton.setColor('#00FF00');
      })
      .on('pointerdown', () => {
        this.continueToNextStage();
      });

    // Exit button
    const exitButton = this.add
      .text(width / 2, height * 0.75, 'Exit to Main Menu', {
        fontFamily: 'Arial Black',
        fontSize: '24px',
        color: '#FF6B6B',
        stroke: '#000000',
        strokeThickness: 3,
        align: 'center',
      })
      .setOrigin(0.5)
      .setInteractive({ useHandCursor: true })
      .on('pointerover', () => {
        exitButton.setColor('#FF8888');
      })
      .on('pointerout', () => {
        exitButton.setColor('#FF6B6B');
      })
      .on('pointerdown', () => {
        this.scene.start('MainMenu');
      });

    // Instructions
    this.add
      .text(width / 2, height * 0.9, 'Choose your path, wizard...', {
        fontFamily: 'Arial',
        fontSize: '18px',
        color: '#FFFFFF',
        align: 'center',
      })
      .setOrigin(0.5);

    // Handle responsive layout
    this.scale.on('resize', () => this.refreshLayout());
    this.refreshLayout();
  }

  private continueToNextStage(): void {
    // Generate new stage and continue
    this.gameManager.nextStage();
    this.scene.start('Game');
  }

  private refreshLayout(): void {
    const { width, height } = this.scale;
    this.cameras.resize(width, height);
  }
}
