import Phaser from 'phaser';
import { Player } from './Player';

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

  update(player: Player): void {
    if (!player || !this.active) return;

    // Move toward player
    const angle = Phaser.Math.Angle.Between(this.x, this.y, player.x, player.y);
    this.setVelocity(
      Math.cos(angle) * this.speed,
      Math.sin(angle) * this.speed
    );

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
