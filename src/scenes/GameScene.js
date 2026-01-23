import Phaser from 'phaser';
import { Player } from '../entities/Player.js';
import { EnemySpawner } from '../systems/EnemySpawner.js';
import { Weapon } from '../entities/Projectile.js';
import { ExperienceShard } from '../entities/ExperienceShard.js';
import { LevelSystem } from '../systems/LevelSystem.js';
import { LevelUpUI } from '../ui/LevelUpUI.js';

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

    // Create experience shards group
    this.expShards = this.physics.add.group({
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

    // Level system
    this.levelSystem = new LevelSystem(this);
    this.levelUpUI = new LevelUpUI(this);
    this.isPaused = false;

    // Create XP bar UI
    this.createExpBar();
  }

  createExpBar() {
    const barWidth = 200;
    const barHeight = 10;
    const x = 16;
    const y = 72;

    // Background
    this.expBarBg = this.add.graphics();
    this.expBarBg.fillStyle(0x000000, 0.8);
    this.expBarBg.fillRoundedRect(x, y, barWidth, barHeight, 3);
    this.expBarBg.lineStyle(2, 0x00ffff, 1);
    this.expBarBg.strokeRoundedRect(x, y, barWidth, barHeight, 3);
    this.expBarBg.setScrollFactor(0);
    this.expBarBg.setDepth(100);

    // XP fill bar
    this.expBar = this.add.graphics();
    this.expBar.setScrollFactor(0);
    this.expBar.setDepth(101);

    // Level text
    this.levelText = this.add.text(x + barWidth + 10, y + barHeight / 2, 'Lv.1', {
      fontFamily: 'monospace',
      fontSize: '14px',
      fill: '#00ffff',
      stroke: '#000',
      strokeThickness: 2
    });
    this.levelText.setOrigin(0, 0.5);
    this.levelText.setScrollFactor(0);
    this.levelText.setDepth(100);

    this.updateExpBar();
  }

  updateExpBar() {
    const barWidth = 196;
    const x = 18;
    const y = 74;
    const progress = this.levelSystem.getExpProgress();

    this.expBar.clear();
    this.expBar.fillStyle(0x00ffff, 1);
    this.expBar.fillRoundedRect(x, y, barWidth * progress, 6, 2);

    this.levelText.setText(`Lv.${this.levelSystem.level}`);
  }

  showLevelUpScreen() {
    const upgrades = this.levelSystem.getRandomUpgrades(3);
    this.levelUpUI.show(upgrades, (selectedUpgrade) => {
      selectedUpgrade.apply(this.player, this.weapon);
      this.updateExpBar();
    });
  }

  createBackground() {
    const tileSize = 128;
    const graphics = this.add.graphics();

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

    // Create tiling background
    this.background = this.add.tileSprite(0, 0, 2000, 2000, 'groundTile');
    this.background.setOrigin(0.5);
    this.background.setDepth(-10);

    // Add scattered decorations
    this.createDecorations();
  }

  createDecorations() {
    this.decorations = this.add.group();
    const decorationCount = 100;

    for (let i = 0; i < decorationCount; i++) {
      const x = Phaser.Math.Between(-1500, 1500);
      const y = Phaser.Math.Between(-1500, 1500);
      const type = Phaser.Math.Between(0, 2);

      const graphics = this.add.graphics();
      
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

    // Player picks up experience shard
    this.physics.add.overlap(
      this.player,
      this.expShards,
      this.handleExpPickup,
      null,
      this
    );
  }

  handleProjectileHit(projectile, enemy) {
    const damage = projectile.damage || 1;
    projectile.destroy();
    const killed = enemy.takeDamage(damage);
    if (killed) {
      // Spawn experience shard at enemy position
      this.spawnExpShard(enemy.x, enemy.y);
    }
  }

  spawnExpShard(x, y) {
    const shard = new ExperienceShard(this, x, y, 10);
    this.expShards.add(shard);
  }

  handleExpPickup(player, shard) {
    const value = shard.collect();
    if (value > 0) {
      const leveledUp = this.levelSystem.addExperience(value);
      this.updateExpBar();

      if (leveledUp) {
        this.showLevelUpScreen();
      }
    }
  }

  handlePlayerHit(player, enemy) {
    // Flash red effect
    this.cameras.main.flash(100, 255, 0, 0);
    
    // Player takes damage
    const isDead = player.takeDamage(1);
    
    // Destroy the enemy that touched player
    enemy.destroyEnemy();
    
    if (isDead) {
      this.handleGameOver();
    }
  }

  handleGameOver() {
    // Stop all timers
    this.weapon.fireTimer.remove();
    this.enemySpawner.spawnTimer.remove();

    // Show game over text
    const gameOverText = this.add.text(400, 300, 'GAME OVER', {
      fontFamily: 'monospace',
      fontSize: '48px',
      fill: '#ff4757',
      stroke: '#000',
      strokeThickness: 6
    });
    gameOverText.setOrigin(0.5);
    gameOverText.setScrollFactor(0);
    gameOverText.setDepth(200);

    const restartText = this.add.text(400, 360, 'Press R to restart', {
      fontFamily: 'monospace',
      fontSize: '20px',
      fill: '#ffffff',
      stroke: '#000',
      strokeThickness: 3
    });
    restartText.setOrigin(0.5);
    restartText.setScrollFactor(0);
    restartText.setDepth(200);

    // Listen for restart
    this.input.keyboard.once('keydown-R', () => {
      this.scene.restart();
    });

    // Freeze player
    this.player.setVelocity(0);
    this.player.speed = 0;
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

    // Update experience shards (magnet effect)
    this.expShards.getChildren().forEach(shard => {
      if (shard.active) {
        shard.update(this.player);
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
