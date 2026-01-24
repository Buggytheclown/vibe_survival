import Phaser from 'phaser';

interface PlayerCursors {
  up: Phaser.Input.Keyboard.Key;
  down: Phaser.Input.Keyboard.Key;
  left: Phaser.Input.Keyboard.Key;
  right: Phaser.Input.Keyboard.Key;
}

export class Player extends Phaser.Physics.Arcade.Sprite {
  declare body: Phaser.Physics.Arcade.Body;
  
  speed: number;
  maxHealth: number;
  health: number;
  magnetRange: number;
  cursors: PlayerCursors;

  constructor(scene: Phaser.Scene, x: number, y: number) {
    // Create a graphics texture for the player
    const graphics = scene.add.graphics();
    graphics.fillStyle(0x00ff88, 1);
    graphics.fillRoundedRect(0, 0, 32, 32, 4);
    graphics.generateTexture('player', 32, 32);
    graphics.destroy();

    super(scene, x, y, 'player');

    // Add to scene and enable physics
    scene.add.existing(this);
    scene.physics.add.existing(this);

    // Player properties
    this.speed = 200;
    this.maxHealth = 10;
    this.health = this.maxHealth;
    this.magnetRange = 100;
    this.setCollideWorldBounds(false);
    this.setDepth(10);

    // Setup WASD controls
    const keyboard = scene.input.keyboard;
    if (!keyboard) {
      throw new Error('Keyboard input not available');
    }
    
    this.cursors = {
      up: keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.W),
      down: keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.S),
      left: keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.A),
      right: keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.D)
    };
  }

  takeDamage(amount: number = 1): boolean {
    this.health -= amount;
    if (this.health < 0) this.health = 0;

    // Flash red on hit
    this.setTint(0xff0000);
    this.scene.time.delayedCall(100, () => {
      if (this.active) this.clearTint();
    });

    return this.health <= 0;
  }

  update(): void {
    // Reset velocity
    this.setVelocity(0);

    // Horizontal movement
    if (this.cursors.left.isDown) {
      this.setVelocityX(-this.speed);
    } else if (this.cursors.right.isDown) {
      this.setVelocityX(this.speed);
    }

    // Vertical movement
    if (this.cursors.up.isDown) {
      this.setVelocityY(-this.speed);
    } else if (this.cursors.down.isDown) {
      this.setVelocityY(this.speed);
    }

    // Normalize diagonal movement
    if (this.body.velocity.x !== 0 && this.body.velocity.y !== 0) {
      this.body.velocity.normalize().scale(this.speed);
    }
  }
}
