import Phaser from 'phaser';
import { Player } from '../entities/Player.js';
import { EnemySpawner } from '../systems/EnemySpawner.js';
import { Weapon } from '../entities/Projectile.js';

export class GameScene extends Phaser.Scene {
  constructor() {
    super({ key: 'GameScene' });
  }

  create() {
    // Create infinite grid background
    this.createBackground();

    // Create player at center of world
    this.player = new Player(this, 0, 0);

    // Create enemy group
    this.enemies = this.physics.add.group({
      classType: Phaser.Physics.Arcade.Sprite,
      runChildUpdate: false
    });

    // Create projectile group
    this.projectiles = this.physics.add.group({
      classType: Phaser.Physics.Arcade.Sprite
    });

    // Setup enemy spawner
    this.enemySpawner = new EnemySpawner(this, this.enemies);

    // Setup weapon system
    this.weapon = new Weapon(this, this.player, this.projectiles, this.enemies);

    // Setup collisions
    this.setupCollisions();

    // Setup camera to follow player
    this.cameras.main.startFollow(this.player, true, 0.1, 0.1);
    this.cameras.main.setZoom(1);

    // Difficulty timer - increase every 30 seconds
    this.time.addEvent({
      delay: 30000,
      callback: () => this.enemySpawner.increaseDifficulty(),
      loop: true
    });

    // Score
    this.score = 0;
    this.scoreText = this.add.text(16, 16, 'Score: 0', {
      fontFamily: 'monospace',
      fontSize: '24px',
      fill: '#00ff88',
      stroke: '#000',
      strokeThickness: 4
    });
    this.scoreText.setScrollFactor(0);
    this.scoreText.setDepth(100);
  }

  createBackground() {
    // Create a tiling grid background
    const gridSize = 64;
    const graphics = this.add.graphics();
    
    graphics.lineStyle(1, 0x2a2a4a, 0.5);
    
    // Draw grid
    for (let i = 0; i <= gridSize; i++) {
      graphics.moveTo(i * gridSize, 0);
      graphics.lineTo(i * gridSize, gridSize * gridSize);
      graphics.moveTo(0, i * gridSize);
      graphics.lineTo(gridSize * gridSize, i * gridSize);
    }
    graphics.strokePath();
    graphics.generateTexture('grid', gridSize * gridSize, gridSize * gridSize);
    graphics.destroy();

    // Create tiling sprite that follows camera
    this.background = this.add.tileSprite(0, 0, 2000, 2000, 'grid');
    this.background.setOrigin(0.5);
    this.background.setDepth(-1);
  }

  setupCollisions() {
    // Projectile hits enemy
    this.physics.add.overlap(
      this.projectiles,
      this.enemies,
      this.handleProjectileHit,
      null,
      this
    );

    // Enemy touches player
    this.physics.add.overlap(
      this.player,
      this.enemies,
      this.handlePlayerHit,
      null,
      this
    );
  }

  handleProjectileHit(projectile, enemy) {
    projectile.destroy();
    const killed = enemy.takeDamage(1);
    if (killed) {
      this.score += 10;
      this.scoreText.setText(`Score: ${this.score}`);
    }
  }

  handlePlayerHit(player, enemy) {
    // Flash red effect
    this.cameras.main.flash(100, 255, 0, 0);
    
    // Destroy the enemy that touched player
    enemy.destroy();
    
    // Optional: Add damage/health system here
  }

  update() {
    // Update player
    if (this.player) {
      this.player.update();
    }

    // Update all enemies
    this.enemies.getChildren().forEach(enemy => {
      if (enemy.active) {
        enemy.update(this.player);
      }
    });

    // Update background position to follow player
    if (this.background && this.player) {
      this.background.setPosition(this.player.x, this.player.y);
      this.background.tilePositionX = this.player.x;
      this.background.tilePositionY = this.player.y;
    }
  }
}
