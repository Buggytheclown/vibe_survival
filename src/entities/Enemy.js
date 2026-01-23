import Phaser from 'phaser';

export class Enemy extends Phaser.Physics.Arcade.Sprite {
  constructor(scene, x, y) {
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
    this.health = 1;
    this.setDepth(5);
  }

  update(player) {
    if (!player || !this.active) return;

    // Move toward player
    const angle = Phaser.Math.Angle.Between(this.x, this.y, player.x, player.y);
    this.setVelocity(
      Math.cos(angle) * this.speed,
      Math.sin(angle) * this.speed
    );
  }

  takeDamage(amount = 1) {
    this.health -= amount;
    if (this.health <= 0) {
      this.destroy();
      return true;
    }
    return false;
  }
}
