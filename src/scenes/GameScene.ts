import Phaser from 'phaser';
import { Player } from '../entities/Player';
import { Enemy, IgniteExplosionData } from '../entities/Enemy';
import { EnemySpawner } from '../systems/EnemySpawner';
import { Projectile } from '../entities/Projectile';
import { Weapon } from '../systems/Weapon';
import { ExperienceShard } from '../entities/ExperienceShard';
import { GemSystem } from '../systems/GemSystem';
import { Camp } from '../entities/Camp';
import { Background } from '../systems/Background';
import { PlayerStatsUI } from '../ui/PlayerStatsUI';
import { GameInfoUI } from '../ui/GameInfoUI';
import { GemUI } from '../ui/GemUI';

export class GameScene extends Phaser.Scene {
  player!: Player;
  enemies!: Phaser.Physics.Arcade.Group;
  projectiles!: Phaser.Physics.Arcade.Group;
  expShards!: Phaser.Physics.Arcade.Group;
  enemySpawner!: EnemySpawner;
  weapon!: Weapon;
  gemSystem!: GemSystem;
  isPaused: boolean = false;
  camp!: Camp;

  private background!: Background;
  private playerStatsUI!: PlayerStatsUI;
  private gameInfoUI!: GameInfoUI;
  // @ts-ignore - GemUI is used for side effects (rendering)
  private gemUI!: GemUI;
  private fpsText!: Phaser.GameObjects.Text;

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

    // Setup gem system (must be created before weapon)
    this.gemSystem = new GemSystem(this);

    // Setup weapon system (now uses gem system for stats)
    this.weapon = new Weapon(this, this.player, this.projectiles, this.enemies, this.gemSystem);

    // Register callback for AOE kills (blast attacks)
    this.weapon.onAoeKill((enemy) => this.handleEnemyKill(enemy));

    // Listen for enemy death events (poison DOT, ignite explosions)
    this.events.on(Enemy.EVENT_KILLED, (enemy: Enemy) => this.handleEnemyKill(enemy));
    this.events.on(Enemy.EVENT_IGNITE_EXPLOSION, (enemy: Enemy, explosionData: IgniteExplosionData) => {
      this.handleIgniteExplosion(enemy, explosionData);
    });

    // Setup collisions
    this.setupCollisions();

    // Setup camera to follow player (higher lerp = more responsive, 1 = instant)
    this.cameras.main.startFollow(this.player, true, 0.5, 0.5);
    this.cameras.main.setZoom(1);

    this.isPaused = false;

    // Create UI elements
    this.playerStatsUI = new PlayerStatsUI(this, this.player, this.gemSystem);
    this.gameInfoUI = new GameInfoUI(this);
    this.gemUI = new GemUI(this, this.gemSystem);

    // FPS counter
    this.fpsText = this.add.text(10, 580, 'FPS: 0', {
      fontFamily: 'monospace',
      fontSize: '14px',
      color: '#00ff00',
      stroke: '#000',
      strokeThickness: 2
    });
    this.fpsText.setScrollFactor(0);
    this.fpsText.setDepth(999);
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
    
    // Skip if we already hit this enemy (for bouncing/forking projectiles)
    if (projectile.hitEnemies.has(enemy)) return;
    
    // Mark this enemy as hit
    projectile.hitEnemies.add(enemy);
    
    // Apply damage (or poison if enabled)
    const killed = projectile.applyDamageToEnemy(enemy);
    
    if (killed) {
      this.handleEnemyKill(enemy);
    }

    // Handle Pierce - projectile passes through enemy and continues
    if (projectile.pierceCount > 0) {
      projectile.pierceCount--;
      return; // Continue without destroying
    }

    // Handle Fork - projectile splits into 2 on hit
    if (projectile.forkCount > 0) {
      this.spawnForkedProjectiles(projectile);
      projectile.destroy();
      return;
    }

    // Handle Chain - projectile redirects to next enemy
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

  private spawnForkedProjectiles(parentProjectile: Projectile): void {
    const currentAngle = parentProjectile.getCurrentAngle();
    const forkAngle = Projectile.FORK_ANGLE;
    
    // Spawn 2 projectiles at ±30 degrees from original direction
    const angles = [currentAngle - forkAngle, currentAngle + forkAngle];
    
    for (const angle of angles) {
      const forkedProjectile = parentProjectile.fork(this);
      this.projectiles.add(forkedProjectile);
      forkedProjectile.fireAtAngle(angle);
    }
  }

  /** Central handler for enemy death - spawns XP shard and tracks kill */
  handleEnemyKill(enemy: Enemy): void {
    const shard = new ExperienceShard(this, enemy.x, enemy.y, 10);
    this.expShards.add(shard);
    this.gameInfoUI.addKill();
  }

  /** Handle ignite explosion when ignited enemy dies */
  private handleIgniteExplosion(deadEnemy: Enemy, explosionData: IgniteExplosionData): void {
    const { x, y, radius, damage, igniteStatus } = explosionData;
    
    // Track the kill and spawn XP for the enemy that just died from ignite
    this.handleEnemyKill(deadEnemy);

    // Create orange explosion visual effect immediately
    this.createIgniteExplosionEffect(x, y, radius);

    // Delay the actual damage/ignite spread to create chain reaction feel
    this.time.delayedCall(150, () => {
      // Deal damage and spread ignite to all enemies in radius
      this.enemies.getChildren().forEach((gameObject) => {
        const enemy = gameObject as Enemy;
        if (!enemy.active || enemy.getIsDying()) return;

        const dist = Phaser.Math.Distance.Between(x, y, enemy.x, enemy.y);

        if (dist <= radius) {
          // Apply ignite FIRST so if they die from explosion damage, they'll explode too
          enemy.applyIgnite(
            igniteStatus.damagePerSecond,
            igniteStatus.duration,
            igniteStatus.explosionRadius,
            igniteStatus.explosionDamagePercent
          );

          // Deal explosion damage
          if (damage > 0) {
            const killed = enemy.takeDamage(damage);
            if (killed) {
              this.handleEnemyKill(enemy);
            }
          }
        }
      });
    });
  }

  /** Create orange explosion visual for ignite */
  private createIgniteExplosionEffect(x: number, y: number, radius: number): void {
    // Create expanding orange circle
    const circle = this.add.circle(x, y, 0, 0x331100, 0.4);
    circle.setStrokeStyle(3, 0xff6600, 0.8);
    circle.setDepth(7);

    // Animate the explosion expanding
    this.tweens.add({
      targets: circle,
      radius: radius,
      alpha: 0,
      duration: 400,
      ease: 'Power2',
      onComplete: () => {
        circle.destroy();
      }
    });

    // Add some particle-like effects (small circles bursting out)
    for (let i = 0; i < 6; i++) {
      const angle = (i / 6) * Math.PI * 2;
      const particle = this.add.circle(x, y, 4, 0xff6600, 0.8);
      particle.setDepth(8);

      this.tweens.add({
        targets: particle,
        x: x + Math.cos(angle) * radius * 0.8,
        y: y + Math.sin(angle) * radius * 0.8,
        alpha: 0,
        scale: 0.2,
        duration: 300,
        ease: 'Power2',
        onComplete: () => {
          particle.destroy();
        }
      });
    }
  }

  private handleExpPickup(
    _playerObj: Phaser.Types.Physics.Arcade.GameObjectWithBody | Phaser.Tilemaps.Tile,
    shardObj: Phaser.Types.Physics.Arcade.GameObjectWithBody | Phaser.Tilemaps.Tile
  ): void {
    const shard = shardObj as ExperienceShard;
    const value = shard.collect();
    if (value > 0) {
      // Distribute XP to all equipped gems
      this.gemSystem.distributeExperience(value);
      this.playerStatsUI.update();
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
    // Update FPS counter
    if (this.fpsText) {
      this.fpsText.setText(`FPS: ${Math.round(this.game.loop.actualFps)}`);
    }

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

    // Update weapon (for aura visual following player)
    if (this.weapon) {
      this.weapon.update();
    }

    // Get delta time for DOT processing
    const delta = this.game.loop.delta;

    // Update all enemies (pass camp so they avoid it)
    this.enemies.getChildren().forEach((gameObject) => {
      const enemy = gameObject as Enemy;
      if (enemy.active) {
        enemy.update(this.player, this.camp, delta);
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
