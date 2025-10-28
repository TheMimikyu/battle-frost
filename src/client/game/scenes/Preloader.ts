import { Scene } from 'phaser';

export class Preloader extends Scene {
  constructor() {
    super('Preloader');
  }

  init() {
    const { width, height } = this.scale;

    // Dark winter background
    this.cameras.main.setBackgroundColor('#001122');

    // Title text
    this.add
      .text(width / 2, height * 0.3, 'Frostfall: Defense of the Town', {
        fontFamily: 'Arial Black',
        fontSize: '32px',
        color: '#87CEEB',
        stroke: '#000080',
        strokeThickness: 4,
        align: 'center',
      })
      .setOrigin(0.5);

    // Subtitle
    this.add
      .text(width / 2, height * 0.4, 'The White Walkers are coming...', {
        fontFamily: 'Arial',
        fontSize: '18px',
        color: '#C0C0C0',
        align: 'center',
      })
      .setOrigin(0.5);

    // Progress bar background
    this.add.rectangle(width / 2, height * 0.6, 468, 32, 0x000000).setStrokeStyle(2, 0x87ceeb);

    // Progress bar
    const bar = this.add.rectangle(width / 2 - 230, height * 0.6, 4, 28, 0x4169e1);

    // Loading text
    const loadingText = this.add
      .text(width / 2, height * 0.7, 'Loading... 0%', {
        fontFamily: 'Arial',
        fontSize: '16px',
        color: '#FFFFFF',
        align: 'center',
      })
      .setOrigin(0.5);

    // Update progress
    this.load.on('progress', (progress: number) => {
      bar.width = 4 + 460 * progress;
      loadingText.setText(`Loading... ${Math.round(progress * 100)}%`);
    });
  }

  preload() {
    //  Load the assets for the game - Replace with your own assets
    this.load.setPath('assets');

    this.load.image('logo', 'logo.png');
  }

  create() {
    //  When all the assets have loaded, it's often worth creating global objects here that the rest of the game can use.
    //  For example, you can define global animations here, so we can use them in other scenes.

    //  Move to the MainMenu. You could also swap this for a Scene Transition, such as a camera fade.
    this.scene.start('MainMenu');
  }
}
