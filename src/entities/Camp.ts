import Phaser from 'phaser';

export interface CampBounds {
  x: number;
  y: number;
  width: number;
  height: number;
  exitX: number; // Right side exit position
}

export class Camp {
  scene: Phaser.Scene;
  bounds: CampBounds;
  private graphics!: Phaser.GameObjects.Graphics;
  private campfire!: Phaser.GameObjects.Graphics;
  private fireGlow!: Phaser.GameObjects.Graphics;

  constructor(scene: Phaser.Scene, x: number, y: number) {
    this.scene = scene;
    
    // Camp dimensions
    const width = 300;
    const height = 300;
    
    this.bounds = {
      x: x - width / 2,
      y: y - height / 2,
      width,
      height,
      exitX: x + width / 2 // Exit on the right
    };

    this.createCampVisuals();
    this.createCampfire();
  }

  private createCampVisuals(): void {
    this.graphics = this.scene.add.graphics();
    this.graphics.setDepth(-3);

    const { x, y, width, height } = this.bounds;
    const wallThickness = 8;
    const exitWidth = 50;
    const exitY = y + (height - exitWidth) / 2;

    // Ground - slightly different color for camp floor
    this.graphics.fillStyle(0x2a3d2a, 1);
    this.graphics.fillRect(x, y, width, height);

    // Add some floor texture
    this.graphics.fillStyle(0x3a4d3a, 0.5);
    for (let i = 0; i < 20; i++) {
      const px = Phaser.Math.Between(x + 10, x + width - 10);
      const py = Phaser.Math.Between(y + 10, y + height - 10);
      this.graphics.fillCircle(px, py, Phaser.Math.Between(3, 8));
    }

    // Draw wooden fence/walls
    this.graphics.fillStyle(0x5c3d2e, 1); // Dark wood color
    this.graphics.lineStyle(2, 0x8b5a2b, 1); // Lighter wood outline

    // Top wall
    this.graphics.fillRect(x, y, width, wallThickness);
    this.graphics.strokeRect(x, y, width, wallThickness);

    // Bottom wall
    this.graphics.fillRect(x, y + height - wallThickness, width, wallThickness);
    this.graphics.strokeRect(x, y + height - wallThickness, width, wallThickness);

    // Left wall (full)
    this.graphics.fillRect(x, y, wallThickness, height);
    this.graphics.strokeRect(x, y, wallThickness, height);

    // Right wall (with exit gap)
    // Top part
    this.graphics.fillRect(x + width - wallThickness, y, wallThickness, (height - exitWidth) / 2);
    this.graphics.strokeRect(x + width - wallThickness, y, wallThickness, (height - exitWidth) / 2);
    // Bottom part
    this.graphics.fillRect(x + width - wallThickness, exitY + exitWidth, wallThickness, (height - exitWidth) / 2);
    this.graphics.strokeRect(x + width - wallThickness, exitY + exitWidth, wallThickness, (height - exitWidth) / 2);

    // Add fence posts/stakes
    this.graphics.fillStyle(0x4a2f20, 1);
    const postSpacing = 20;
    
    // Top wall posts
    for (let px = x; px <= x + width; px += postSpacing) {
      this.graphics.fillRect(px - 2, y - 4, 4, wallThickness + 4);
    }
    // Bottom wall posts
    for (let px = x; px <= x + width; px += postSpacing) {
      this.graphics.fillRect(px - 2, y + height - wallThickness, 4, wallThickness + 4);
    }
    // Left wall posts
    for (let py = y; py <= y + height; py += postSpacing) {
      this.graphics.fillRect(x - 4, py - 2, wallThickness + 4, 4);
    }

    // Exit markers (torches on sides of exit)
    this.drawTorch(x + width - 4, exitY - 8);
    this.drawTorch(x + width - 4, exitY + exitWidth + 4);

    // Add "SAFE ZONE" text
    const safeText = this.scene.add.text(x + width / 2, y - 20, '⛺ SAFE ZONE', {
      fontFamily: 'monospace',
      fontSize: '12px',
      color: '#8b5a2b',
      stroke: '#000',
      strokeThickness: 2
    });
    safeText.setOrigin(0.5);
    safeText.setDepth(-2);
  }

  private drawTorch(x: number, y: number): void {
    // Torch base
    this.graphics.fillStyle(0x4a2f20, 1);
    this.graphics.fillRect(x - 3, y, 6, 12);
    
    // Flame
    this.graphics.fillStyle(0xff6b35, 1);
    this.graphics.fillTriangle(x, y - 8, x - 5, y + 2, x + 5, y + 2);
    this.graphics.fillStyle(0xffcc00, 1);
    this.graphics.fillTriangle(x, y - 5, x - 3, y, x + 3, y);
  }

  private createCampfire(): void {
    const centerX = this.bounds.x + this.bounds.width / 2 - 20;
    const centerY = this.bounds.y + this.bounds.height / 2;

    // Fire glow effect (animated)
    this.fireGlow = this.scene.add.graphics();
    this.fireGlow.setDepth(-2);
    this.fireGlow.setAlpha(0.3);

    // Campfire stones
    this.campfire = this.scene.add.graphics();
    this.campfire.setDepth(-1);

    // Draw stone ring
    this.campfire.fillStyle(0x4a4a4a, 1);
    const stoneCount = 8;
    for (let i = 0; i < stoneCount; i++) {
      const angle = (i / stoneCount) * Math.PI * 2;
      const sx = centerX + Math.cos(angle) * 15;
      const sy = centerY + Math.sin(angle) * 12;
      this.campfire.fillEllipse(sx, sy, 8, 6);
    }

    // Draw logs
    this.campfire.fillStyle(0x5c3d2e, 1);
    this.campfire.fillRect(centerX - 12, centerY - 2, 24, 6);
    this.campfire.fillRect(centerX - 3, centerY - 10, 6, 20);

    // Draw flame base
    this.campfire.fillStyle(0xff6b35, 0.9);
    this.campfire.fillTriangle(centerX, centerY - 20, centerX - 10, centerY + 5, centerX + 10, centerY + 5);
    
    // Inner flame
    this.campfire.fillStyle(0xffcc00, 1);
    this.campfire.fillTriangle(centerX, centerY - 15, centerX - 6, centerY + 2, centerX + 6, centerY + 2);

    // Animate fire glow
    this.scene.tweens.add({
      targets: this.fireGlow,
      alpha: { from: 0.2, to: 0.4 },
      duration: 500,
      yoyo: true,
      repeat: -1,
      ease: 'Sine.easeInOut'
    });

    // Update glow position
    this.updateFireGlow(centerX, centerY);
  }

  private updateFireGlow(x: number, y: number): void {
    this.fireGlow.clear();
    this.fireGlow.fillStyle(0xff8800, 1);
    this.fireGlow.fillCircle(x, y, 35);
    this.fireGlow.fillStyle(0xffcc00, 0.5);
    this.fireGlow.fillCircle(x, y, 20);
  }

  isPlayerInCamp(playerX: number, playerY: number): boolean {
    const { x, y, width, height } = this.bounds;
    return (
      playerX >= x &&
      playerX <= x + width &&
      playerY >= y &&
      playerY <= y + height
    );
  }

  isPositionInCamp(posX: number, posY: number, margin: number = 0): boolean {
    const { x, y, width, height } = this.bounds;
    return (
      posX >= x - margin &&
      posX <= x + width + margin &&
      posY >= y - margin &&
      posY <= y + height + margin
    );
  }

  getExitPosition(): { x: number; y: number } {
    return {
      x: this.bounds.exitX + 30, // Just outside the exit
      y: this.bounds.y + this.bounds.height / 2
    };
  }

  getCampCenter(): { x: number; y: number } {
    return {
      x: this.bounds.x + this.bounds.width / 2,
      y: this.bounds.y + this.bounds.height / 2
    };
  }
}
