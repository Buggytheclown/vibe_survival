import Phaser from 'phaser';
import { Player } from '../entities/Player';
import { Enemy } from '../entities/Enemy';
import { EnemySpawner } from '../systems/EnemySpawner';
import { Projectile, Weapon } from '../entities/Projectile';
import { ExperienceShard } from '../entities/ExperienceShard';
import { LevelSystem } from '../systems/LevelSystem';
import { LevelUpUI } from '../ui/LevelUpUI';
import { Camp } from '../entities/Camp';
import { Background } from '../systems/Background';
import { PlayerStatsUI } from '../ui/PlayerStatsUI';
import { GameInfoUI } from '../ui/GameInfoUI';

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

  private background!: Background;
  private playerStatsUI!: PlayerStatsUI;
  private gameInfoUI!: GameInfoUI;

  constructor() {
    super({ key: 'GameScene' });
  }

  preload(): void {
    Enemy.preload(this);
    Player.preload(this);
  }

  create(): void {
    // Create infinite grid background
    this.background = new Background(this);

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

    // Create UI elements
    this.playerStatsUI = new PlayerStatsUI(this, this.player, this.levelSystem);
    this.gameInfoUI = new GameInfoUI(this);
  }

  private showLevelUpScreen(): void {
    const upgrades = this.levelSystem.getRandomUpgrades(3);
    this.levelUpUI.show(upgrades, (selectedUpgrade) => {
      selectedUpgrade.apply(this.player, this.weapon);
      this.playerStatsUI.update();
    });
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
      this.gameInfoUI.addKill();
    }

    // Check if projectile can bounce
    if (projectile.bounceCount > 0) {
      // Find next enemy within bounce range
      const nextEnemy = Projectile.findNearestEnemyFrom(
        projectile.x,
        projectile.y,
        this.enemies,
        projectile.hitEnemies,
        Projectile.BOUNCE_RANGE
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
      this.playerStatsUI.update();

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

    // Player takes damage
    const isDead = player.takeDamage(1);

    // Destroy the enemy that touched player
    enemy.destroyEnemy();

    if (isDead) {
      this.handleGameOver();
    }
  }

  private handleGameOver(): void {
    // Stop spawning and weapon
    this.enemySpawner.stop();
    this.weapon.fireTimer.remove();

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

    // Update enemy spawner and UI
    if (this.enemySpawner) {
      this.enemySpawner.update();
      this.gameInfoUI.update(
        this.enemySpawner.getDistanceDifficulty(),
        this.enemies.countActive(true)
      );
    }

    // Update player stats UI
    if (this.playerStatsUI) {
      this.playerStatsUI.update();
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
      this.background.update(this.player.x, this.player.y);
    }
  }
}
