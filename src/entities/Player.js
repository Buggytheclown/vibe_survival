import Phaser from 'phaser';

export class Player extends Phaser.Physics.Arcade.Sprite {
  constructor(scene, x, y) {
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
    this.magnetRange = 100; // Range for picking up experience shards
    this.setCollideWorldBounds(false);
    this.setDepth(10);

    // Create HP bar
    this.createHealthBar(scene);

    // Setup WASD controls
    this.cursors = {
      up: scene.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.W),
      down: scene.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.S),
      left: scene.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.A),
      right: scene.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.D)
    };
  }

  createHealthBar(scene) {
    const barWidth = 200;
    const barHeight = 16;
    const x = 16;
    const y = 50;

    // Background
    this.hpBarBg = scene.add.graphics();
    this.hpBarBg.fillStyle(0x000000, 0.8);
    this.hpBarBg.fillRoundedRect(x, y, barWidth, barHeight, 4);
    this.hpBarBg.lineStyle(2, 0x00ff88, 1);
    this.hpBarBg.strokeRoundedRect(x, y, barWidth, barHeight, 4);
    this.hpBarBg.setScrollFactor(0);
    this.hpBarBg.setDepth(100);

    // Health bar
    this.hpBar = scene.add.graphics();
    this.hpBar.setScrollFactor(0);
    this.hpBar.setDepth(101);
    this.updateHealthBar();

    // HP text
    this.hpText = scene.add.text(x + barWidth / 2, y + barHeight / 2, `${this.health}/${this.maxHealth}`, {
      fontFamily: 'monospace',
      fontSize: '12px',
      fill: '#ffffff',
      stroke: '#000',
      strokeThickness: 2
    });
    this.hpText.setOrigin(0.5);
    this.hpText.setScrollFactor(0);
    this.hpText.setDepth(102);
  }

  updateHealthBar() {
    const barWidth = 196;
    const barHeight = 12;
    const x = 18;
    const y = 52;
    const healthPercent = this.health / this.maxHealth;

    this.hpBar.clear();
    
    // Color based on health
    let color = 0x00ff88;
    if (healthPercent <= 0.3) color = 0xff4757;
    else if (healthPercent <= 0.6) color = 0xffa502;

    this.hpBar.fillStyle(color, 1);
    this.hpBar.fillRoundedRect(x, y, barWidth * healthPercent, barHeight, 2);

    if (this.hpText) {
      this.hpText.setText(`${this.health}/${this.maxHealth}`);
    }
  }

  takeDamage(amount = 1) {
    this.health -= amount;
    if (this.health < 0) this.health = 0;
    this.updateHealthBar();

    // Flash red on hit
    this.setTint(0xff0000);
    this.scene.time.delayedCall(100, () => {
      if (this.active) this.clearTint();
    });

    return this.health <= 0;
  }

  update() {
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
