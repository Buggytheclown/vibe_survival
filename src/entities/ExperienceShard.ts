import Phaser from 'phaser';
import { Player } from './Player';

export class ExperienceShard extends Phaser.Physics.Arcade.Sprite {
  value: number;
  magnetRange: number;
  magnetSpeed: number;
  collected: boolean;
  private floatTween?: Phaser.Tweens.Tween;
  private rotateTween?: Phaser.Tweens.Tween;
  private isMagneting: boolean = false;

  constructor(scene: Phaser.Scene, x: number, y: number, value: number = 10) {
    // Create shard texture if it doesn't exist
    if (!scene.textures.exists('expShard')) {
      const graphics = scene.add.graphics();

      // Outer glow
      graphics.fillStyle(0x00ffff, 0.3);
      graphics.fillCircle(10, 10, 10);

      // Inner crystal
      graphics.fillStyle(0x00ffff, 0.8);
      graphics.beginPath();
      graphics.moveTo(10, 2);
      graphics.lineTo(14, 10);
      graphics.lineTo(10, 18);
      graphics.lineTo(6, 10);
      graphics.closePath();
      graphics.fillPath();

      // Highlight
      graphics.fillStyle(0xffffff, 0.6);
      graphics.fillTriangle(10, 4, 12, 8, 8, 8);

      graphics.generateTexture('expShard', 20, 20);
      graphics.destroy();
    }

    super(scene, x, y, 'expShard');

    scene.add.existing(this);
    scene.physics.add.existing(this);

    this.value = value;
    this.setDepth(3);
    this.magnetRange = 100;
    this.magnetSpeed = 300;
    this.collected = false;

    // Add floating animation
    this.floatTween = scene.tweens.add({
      targets: this,
      y: y - 5,
      duration: 500,
      yoyo: true,
      repeat: -1,
      ease: 'Sine.easeInOut'
    });

    // Add subtle rotation
    this.rotateTween = scene.tweens.add({
      targets: this,
      angle: 360,
      duration: 3000,
      repeat: -1,
      ease: 'Linear'
    });
  }

  update(player: Player): void {
    if (!player || !this.active || this.collected) return;

    // Check if within magnet range (use player's magnetRange for upgrades)
    const distance = Phaser.Math.Distance.Between(this.x, this.y, player.x, player.y);
    const magnetRange = player.magnetRange || this.magnetRange;

    if (distance < magnetRange) {
      // Stop floating/rotation tweens when magneting - they interfere with physics
      if (!this.isMagneting) {
        this.isMagneting = true;
        if (this.floatTween) {
          this.floatTween.stop();
        }
        if (this.rotateTween) {
          this.rotateTween.stop();
        }
      }

      // Move toward player
      const angle = Phaser.Math.Angle.Between(this.x, this.y, player.x, player.y);
      const speed = this.magnetSpeed * (1 - distance / magnetRange) + 100;
      this.setVelocity(
        Math.cos(angle) * speed,
        Math.sin(angle) * speed
      );
    } else {
      this.setVelocity(0, 0);
    }
  }

  collect(): number {
    if (this.collected) return 0;
    this.collected = true;

    // Quick scale up and fade out effect
    this.scene.tweens.add({
      targets: this,
      scale: 1.5,
      alpha: 0,
      duration: 150,
      onComplete: () => this.destroy()
    });

    return this.value;
  }
}
