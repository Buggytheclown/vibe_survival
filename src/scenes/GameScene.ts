import Phaser from 'phaser';
import { Player } from '../entities/Player';
import { Enemy } from '../entities/Enemy';
import { EnemySpawner } from '../systems/EnemySpawner';
import { Projectile, Weapon } from '../entities/Projectile';
import { ExperienceShard } from '../entities/ExperienceShard';
import { LevelSystem } from '../systems/LevelSystem';
import { LevelUpUI } from '../ui/LevelUpUI';
import { Camp } from '../entities/Camp';

export class GameScene extends Phaser.Scene {
  player!: Player;
  enemies!: Phaser.Physics.Arcade.Group;
  projectiles!: Phaser.Physics.Arcade.Group;
  expShards!: Phaser.Physics.Arcade.Group;
  enemySpawner!: EnemySpawner;
  weapon!: Weapon;
  levelSystem!: LevelSystem;
  levelUpUI!: LevelUpUI;
  isPaused: boolean = false;
  camp!: Camp;

  private background!: Phaser.GameObjects.TileSprite;
  private decorations!: Phaser.GameObjects.Group;
  private expBarBg!: Phaser.GameObjects.Graphics;
  private expBar!: Phaser.GameObjects.Graphics;
  private levelText!: Phaser.GameObjects.Text;
  
  // Difficulty UI elements
  private difficultyBarBg!: Phaser.GameObjects.Graphics;
  private difficultyBar!: Phaser.GameObjects.Graphics;
  private difficultyText!: Phaser.GameObjects.Text;
  private difficultyIcon!: Phaser.GameObjects.Text;

  constructor() {
    super({ key: 'GameScene' });
  }

  create(): void {
    // Create infinite grid background
    this.createBackground();

    // Create the base camp at origin
    this.camp = new Camp(this, 0, 0);

    // Create player inside the camp
    const campCenter = this.camp.getCampCenter();
    this.player = new Player(this, campCenter.x, campCenter.y);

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

    // Level system
    this.levelSystem = new LevelSystem(this);
    this.levelUpUI = new LevelUpUI(this);
    this.isPaused = false;

    // Create XP bar UI
    this.createExpBar();
    
    // Create difficulty UI
    this.createDifficultyUI();
  }

  private createExpBar(): void {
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
      color: '#00ffff',
      stroke: '#000',
      strokeThickness: 2
    });
    this.levelText.setOrigin(0, 0.5);
    this.levelText.setScrollFactor(0);
    this.levelText.setDepth(100);

    this.updateExpBar();
  }

  private updateExpBar(): void {
    const barWidth = 196;
    const x = 18;
    const y = 74;
    const progress = this.levelSystem.getExpProgress();

    this.expBar.clear();
    this.expBar.fillStyle(0x00ffff, 1);
    this.expBar.fillRoundedRect(x, y, barWidth * progress, 6, 2);

    this.levelText.setText(`Lv.${this.levelSystem.level}`);
  }

  private createDifficultyUI(): void {
    const screenWidth = this.cameras.main.width;
    const barWidth = 150;
    const barHeight = 12;
    const x = screenWidth - barWidth - 16;
    const y = 16;

    // Danger icon
    this.difficultyIcon = this.add.text(x - 24, y + barHeight / 2, '☠️', {
      fontSize: '16px'
    });
    this.difficultyIcon.setOrigin(0.5, 0.5);
    this.difficultyIcon.setScrollFactor(0);
    this.difficultyIcon.setDepth(100);

    // Background
    this.difficultyBarBg = this.add.graphics();
    this.difficultyBarBg.fillStyle(0x000000, 0.8);
    this.difficultyBarBg.fillRoundedRect(x, y, barWidth, barHeight, 4);
    this.difficultyBarBg.lineStyle(2, 0x666666, 1);
    this.difficultyBarBg.strokeRoundedRect(x, y, barWidth, barHeight, 4);
    this.difficultyBarBg.setScrollFactor(0);
    this.difficultyBarBg.setDepth(100);

    // Difficulty fill bar
    this.difficultyBar = this.add.graphics();
    this.difficultyBar.setScrollFactor(0);
    this.difficultyBar.setDepth(101);

    // Difficulty text
    this.difficultyText = this.add.text(x + barWidth / 2, y + barHeight + 8, 'SAFE', {
      fontFamily: 'monospace',
      fontSize: '10px',
      color: '#00ff88',
      stroke: '#000',
      strokeThickness: 2
    });
    this.difficultyText.setOrigin(0.5, 0);
    this.difficultyText.setScrollFactor(0);
    this.difficultyText.setDepth(100);

    this.updateDifficultyUI();
  }

  private updateDifficultyUI(): void {
    if (!this.enemySpawner || !this.difficultyBar) return;

    const screenWidth = this.cameras.main.width;
    const barWidth = 146;
    const x = screenWidth - barWidth - 16 - 2;
    const y = 18;
    const difficulty = this.enemySpawner.getDistanceDifficulty();

    // Determine color and label based on difficulty
    let color: number;
    let label: string;
    let borderColor: number;

    if (difficulty === 0) {
      color = 0x00ff88;
      borderColor = 0x00ff88;
      label = 'SAFE ZONE';
    } else if (difficulty < 0.25) {
      color = 0x88ff00;
      borderColor = 0x88ff00;
      label = 'LOW DANGER';
    } else if (difficulty < 0.5) {
      color = 0xffcc00;
      borderColor = 0xffcc00;
      label = 'MODERATE';
    } else if (difficulty < 0.75) {
      color = 0xff8800;
      borderColor = 0xff8800;
      label = 'HIGH DANGER';
    } else {
      color = 0xff4444;
      borderColor = 0xff4444;
      label = 'EXTREME';
    }

    // Update bar fill
    this.difficultyBar.clear();
    if (difficulty > 0) {
      this.difficultyBar.fillStyle(color, 1);
      this.difficultyBar.fillRoundedRect(x, y, barWidth * difficulty, 8, 2);
    }

    // Update border color
    this.difficultyBarBg.clear();
    this.difficultyBarBg.fillStyle(0x000000, 0.8);
    this.difficultyBarBg.fillRoundedRect(screenWidth - 150 - 16, 16, 150, 12, 4);
    this.difficultyBarBg.lineStyle(2, borderColor, 1);
    this.difficultyBarBg.strokeRoundedRect(screenWidth - 150 - 16, 16, 150, 12, 4);

    // Update text
    this.difficultyText.setText(label);
    this.difficultyText.setColor('#' + color.toString(16).padStart(6, '0'));

    // Pulse effect for extreme danger
    if (difficulty >= 0.75) {
      this.difficultyIcon.setScale(1 + Math.sin(this.time.now / 200) * 0.15);
    } else {
      this.difficultyIcon.setScale(1);
    }
  }

  private showLevelUpScreen(): void {
    const upgrades = this.levelSystem.getRandomUpgrades(3);
    this.levelUpUI.show(upgrades, (selectedUpgrade) => {
      selectedUpgrade.apply(this.player, this.weapon);
      this.updateExpBar();
    });
  }

  private createBackground(): void {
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

  private createDecorations(): void {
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

  private setupCollisions(): void {
    // Projectile hits enemy
    this.physics.add.overlap(
      this.projectiles,
      this.enemies,
      this.handleProjectileHit as Phaser.Types.Physics.Arcade.ArcadePhysicsCallback,
      undefined,
      this
    );

    // Enemy touches player
    this.physics.add.overlap(
      this.player,
      this.enemies,
      this.handlePlayerHit as Phaser.Types.Physics.Arcade.ArcadePhysicsCallback,
      undefined,
      this
    );

    // Player picks up experience shard
    this.physics.add.overlap(
      this.player,
      this.expShards,
      this.handleExpPickup as Phaser.Types.Physics.Arcade.ArcadePhysicsCallback,
      undefined,
      this
    );
  }

  private handleProjectileHit(
    projectileObj: Phaser.Types.Physics.Arcade.GameObjectWithBody | Phaser.Tilemaps.Tile,
    enemyObj: Phaser.Types.Physics.Arcade.GameObjectWithBody | Phaser.Tilemaps.Tile
  ): void {
    const projectile = projectileObj as Projectile;
    const enemy = enemyObj as Enemy;
    
    // Skip if we already hit this enemy (for bouncing projectiles)
    if (projectile.hitEnemies.has(enemy)) return;
    
    const damage = projectile.damage || 1;
    const killed = enemy.takeDamage(damage);
    
    if (killed) {
      this.spawnExpShard(enemy.x, enemy.y);
    }

    // Check if projectile can bounce
    if (projectile.bounceCount > 0) {
      const nextEnemy = Projectile.findNearestEnemyFrom(
        projectile.x,
        projectile.y,
        this.enemies,
        projectile.hitEnemies
      );
      
      if (nextEnemy) {
        projectile.bounceToEnemy(nextEnemy);
        return;
      }
    }
    
    projectile.destroy();
  }

  private spawnExpShard(x: number, y: number): void {
    const shard = new ExperienceShard(this, x, y, 10);
    this.expShards.add(shard);
  }

  private handleExpPickup(
    _playerObj: Phaser.Types.Physics.Arcade.GameObjectWithBody | Phaser.Tilemaps.Tile,
    shardObj: Phaser.Types.Physics.Arcade.GameObjectWithBody | Phaser.Tilemaps.Tile
  ): void {
    const shard = shardObj as ExperienceShard;
    const value = shard.collect();
    if (value > 0) {
      const leveledUp = this.levelSystem.addExperience(value);
      this.updateExpBar();

      if (leveledUp) {
        this.showLevelUpScreen();
      }
    }
  }

  private handlePlayerHit(
    playerObj: Phaser.Types.Physics.Arcade.GameObjectWithBody | Phaser.Tilemaps.Tile,
    enemyObj: Phaser.Types.Physics.Arcade.GameObjectWithBody | Phaser.Tilemaps.Tile
  ): void {
    const player = playerObj as Player;
    const enemy = enemyObj as Enemy;
    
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

  private handleGameOver(): void {
    // Stop all timers
    this.weapon.fireTimer.remove();
    this.enemySpawner.spawnTimer.remove();

    // Show game over text
    const gameOverText = this.add.text(400, 300, 'GAME OVER', {
      fontFamily: 'monospace',
      fontSize: '48px',
      color: '#ff4757',
      stroke: '#000',
      strokeThickness: 6
    });
    gameOverText.setOrigin(0.5);
    gameOverText.setScrollFactor(0);
    gameOverText.setDepth(200);

    const restartText = this.add.text(400, 360, 'Press R to restart', {
      fontFamily: 'monospace',
      fontSize: '20px',
      color: '#ffffff',
      stroke: '#000',
      strokeThickness: 3
    });
    restartText.setOrigin(0.5);
    restartText.setScrollFactor(0);
    restartText.setDepth(200);

    // Listen for restart
    this.input.keyboard?.once('keydown-R', () => {
      this.scene.restart();
    });

    // Freeze player
    this.player.setVelocity(0);
    this.player.speed = 0;
  }

  update(): void {
    // Update player
    if (this.player) {
      this.player.update();
    }

    // Update enemy spawn rate based on distance from camp
    if (this.enemySpawner) {
      this.enemySpawner.updateSpawnRate();
      this.updateDifficultyUI();
    }

    // Update all enemies (pass camp so they avoid it)
    this.enemies.getChildren().forEach((gameObject) => {
      const enemy = gameObject as Enemy;
      if (enemy.active) {
        enemy.update(this.player, this.camp);
      }
    });

    // Update experience shards (magnet effect)
    this.expShards.getChildren().forEach((gameObject) => {
      const shard = gameObject as ExperienceShard;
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
