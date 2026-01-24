import Phaser from 'phaser';
import { Player } from './Player';
import { Camp } from './Camp';

export class Enemy extends Phaser.Physics.Arcade.Sprite {
  speed: number;
  maxHealth: number;
  health: number;
  
  private hpBarBg!: Phaser.GameObjects.Graphics;
  private hpBar!: Phaser.GameObjects.Graphics;

  constructor(scene: Phaser.Scene, x: number, y: number) {
    // Create enemy texture if it doesn't exist
    if (!scene.textures.exists('enemy')) {
      const graphics = scene.add.graphics();
      graphics.fillStyle(0xff4757, 1);
      graphics.fillCircle(12, 12, 12);
      graphics.generateTexture('enemy', 24, 24);
      graphics.destroy();
    }

    super(scene, x, y, 'enemy');

    // Add to scene and enable physics
    scene.add.existing(this);
    scene.physics.add.existing(this);

    // Enemy properties
    this.speed = 80;
    this.maxHealth = 2;
    this.health = this.maxHealth;
    this.setDepth(5);

    // Create HP bar
    this.createHealthBar();
  }

  private createHealthBar(): void {
    const barWidth = 28;
    const barHeight = 4;
    const barY = -18;

    // Background (dark)
    this.hpBarBg = this.scene.add.graphics();
    this.hpBarBg.fillStyle(0x000000, 0.7);
    this.hpBarBg.fillRect(-barWidth / 2, barY, barWidth, barHeight);
    this.hpBarBg.setDepth(6);

    // Health bar (red)
    this.hpBar = this.scene.add.graphics();
    this.hpBar.setDepth(7);
    this.updateHealthBar();
  }

  private updateHealthBar(): void {
    const barWidth = 26;
    const barHeight = 2;
    const barY = -17;
    const healthPercent = this.health / this.maxHealth;

    this.hpBar.clear();
    this.hpBar.fillStyle(0xff4757, 1);
    this.hpBar.fillRect(-barWidth / 2, barY, barWidth * healthPercent, barHeight);
  }

  update(player: Player, camp?: Camp): void {
    if (!player || !this.active) return;

    // Calculate direction toward player
    const angle = Phaser.Math.Angle.Between(this.x, this.y, player.x, player.y);
    let targetVelX = Math.cos(angle) * this.speed;
    let targetVelY = Math.sin(angle) * this.speed;

    // If there's a camp, check if moving toward it
    if (camp) {
      const nextX = this.x + targetVelX * 0.1;
      const nextY = this.y + targetVelY * 0.1;
      
      // If next position would be inside camp, stop or redirect
      if (camp.isPositionInCamp(nextX, nextY, 10)) {
        // Stop at camp boundary - enemies cannot enter
        const campCenter = camp.getCampCenter();
        const campBounds = camp.bounds;
        
        // Move along the camp wall instead
        const dx = player.x - this.x;
        const dy = player.y - this.y;
        
        // Determine which side of camp to navigate around
        if (Math.abs(dx) > Math.abs(dy)) {
          // Try to move vertically around
          targetVelX = 0;
          targetVelY = dy > 0 ? this.speed : -this.speed;
          
          // Check if vertical movement would enter camp
          const vertNextY = this.y + targetVelY * 0.1;
          if (camp.isPositionInCamp(this.x, vertNextY, 10)) {
            targetVelY = -targetVelY; // Reverse direction
          }
        } else {
          // Try to move horizontally around
          targetVelY = 0;
          targetVelX = dx > 0 ? this.speed : -this.speed;
          
          // Check if horizontal movement would enter camp
          const horizNextX = this.x + targetVelX * 0.1;
          if (camp.isPositionInCamp(horizNextX, this.y, 10)) {
            targetVelX = -targetVelX; // Reverse direction
          }
        }
        
        // If still stuck, stop
        const finalNextX = this.x + targetVelX * 0.1;
        const finalNextY = this.y + targetVelY * 0.1;
        if (camp.isPositionInCamp(finalNextX, finalNextY, 10)) {
          targetVelX = 0;
          targetVelY = 0;
        }
      }
    }

    this.setVelocity(targetVelX, targetVelY);

    // Update HP bar position
    if (this.hpBarBg && this.hpBar) {
      this.hpBarBg.setPosition(this.x, this.y);
      this.hpBar.setPosition(this.x, this.y);
    }
  }

  takeDamage(amount: number = 1): boolean {
    this.health -= amount;
    this.updateHealthBar();

    // Flash white on hit
    this.setTint(0xffffff);
    this.scene.time.delayedCall(100, () => {
      if (this.active) this.clearTint();
    });

    if (this.health <= 0) {
      this.destroyEnemy();
      return true;
    }
    return false;
  }

  destroyEnemy(): void {
    if (this.hpBarBg) this.hpBarBg.destroy();
    if (this.hpBar) this.hpBar.destroy();
    this.destroy();
  }
}
