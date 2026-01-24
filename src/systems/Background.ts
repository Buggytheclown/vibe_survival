import Phaser from 'phaser';

export class Background {
  private scene: Phaser.Scene;
  private tileSprite: Phaser.GameObjects.TileSprite;
  private decorations: Phaser.GameObjects.Group;

  constructor(scene: Phaser.Scene) {
    this.scene = scene;
    
    this.createGroundTexture();
    this.tileSprite = scene.add.tileSprite(0, 0, 2000, 2000, 'groundTile');
    this.tileSprite.setOrigin(0.5);
    this.tileSprite.setDepth(-10);
    
    this.decorations = scene.add.group();
    this.createDecorations();
  }

  private createGroundTexture(): void {
    const tileSize = 128;
    const graphics = this.scene.add.graphics();

    // Base ground color with subtle noise variation
    graphics.fillStyle(0x1a2f1a, 1);
    graphics.fillRect(0, 0, tileSize, tileSize);

    // Add grass texture pattern
    for (let i = 0; i < 60; i++) {
      const x = Phaser.Math.Between(0, tileSize);
      const y = Phaser.Math.Between(0, tileSize);
      const shade = Phaser.Math.Between(0x1f3d1f, 0x2d4a2d);
      graphics.fillStyle(shade, 0.6);

      // Small grass blades
      graphics.fillRect(x, y, 2, Phaser.Math.Between(3, 8));
    }

    // Add darker patches for depth
    for (let i = 0; i < 8; i++) {
      const x = Phaser.Math.Between(0, tileSize);
      const y = Phaser.Math.Between(0, tileSize);
      graphics.fillStyle(0x0f1f0f, 0.3);
      graphics.fillCircle(x, y, Phaser.Math.Between(8, 20));
    }

    // Add subtle grid lines
    graphics.lineStyle(1, 0x2a4a2a, 0.15);
    graphics.strokeRect(0, 0, tileSize, tileSize);

    graphics.generateTexture('groundTile', tileSize, tileSize);
    graphics.destroy();
  }

  private createDecorations(): void {
    const decorationCount = 100;

    for (let i = 0; i < decorationCount; i++) {
      const x = Phaser.Math.Between(-1500, 1500);
      const y = Phaser.Math.Between(-1500, 1500);
      const type = Phaser.Math.Between(0, 2);

      const graphics = this.scene.add.graphics();

      if (type === 0) {
        // Small rock
        graphics.fillStyle(0x3d3d3d, 0.8);
        graphics.fillEllipse(0, 0, Phaser.Math.Between(8, 16), Phaser.Math.Between(6, 10));
        graphics.fillStyle(0x4a4a4a, 0.5);
        graphics.fillEllipse(-2, -2, 4, 3);
      } else if (type === 1) {
        // Grass tuft
        const bladeCount = Phaser.Math.Between(3, 6);
        graphics.lineStyle(2, 0x3d5c3d, 0.7);
        for (let b = 0; b < bladeCount; b++) {
          const bx = Phaser.Math.Between(-6, 6);
          const height = Phaser.Math.Between(8, 16);
          graphics.beginPath();
          graphics.moveTo(bx, 0);
          graphics.lineTo(bx + Phaser.Math.Between(-4, 4), -height);
          graphics.strokePath();
        }
      } else {
        // Dead leaf / debris
        graphics.fillStyle(0x4a3d2d, 0.6);
        graphics.fillEllipse(0, 0, Phaser.Math.Between(4, 8), Phaser.Math.Between(3, 5));
      }

      graphics.setPosition(x, y);
      graphics.setDepth(-5);
      this.decorations.add(graphics);
    }
  }

  update(playerX: number, playerY: number): void {
    this.tileSprite.setPosition(playerX, playerY);
    this.tileSprite.tilePositionX = playerX;
    this.tileSprite.tilePositionY = playerY;
  }
}
