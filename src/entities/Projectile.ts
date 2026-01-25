import Phaser from 'phaser';
import { Player } from './Player';
import { Enemy } from './Enemy';
import { GemSystem } from '../systems/GemSystem';

export class Projectile extends Phaser.Physics.Arcade.Sprite {
  speed: number;
  baseSpeed: number;
  damage: number;
  lifespan: number;
  bounceCount: number;
  forkCount: number;
  pierceCount: number;
  hitEnemies: Set<Enemy>;
  textureKey: string;
  
  static readonly BOUNCE_RANGE = 250; // Max distance to bounce to next enemy
  static readonly BOUNCE_SPEED_MULTIPLIER = 1.15; // Speed boost per bounce
  static readonly FORK_ANGLE = Math.PI / 6; // 30 degrees fork spread

  constructor(scene: Phaser.Scene, x: number, y: number, textureKey: string = 'projectile-arrow', speed: number = 400) {
    super(scene, x, y, textureKey);

    scene.add.existing(this);
    scene.physics.add.existing(this);

    this.baseSpeed = speed;
    this.speed = this.baseSpeed;
    this.damage = 1;
    this.lifespan = 2000;
    this.bounceCount = 0;
    this.forkCount = 0;
    this.pierceCount = 0;
    this.hitEnemies = new Set();
    this.textureKey = textureKey;
    this.setDepth(8);

    // Auto-destroy after lifespan
    scene.time.delayedCall(this.lifespan, () => {
      if (this.active) this.destroy();
    });
  }

  fire(targetX: number, targetY: number): void {
    const angle = Phaser.Math.Angle.Between(this.x, this.y, targetX, targetY);
    this.setVelocity(
      Math.cos(angle) * this.speed,
      Math.sin(angle) * this.speed
    );
    this.setRotation(angle);
  }

  fireAtAngle(angle: number): void {
    this.setVelocity(
      Math.cos(angle) * this.speed,
      Math.sin(angle) * this.speed
    );
    this.setRotation(angle);
  }

  /** Get the current direction angle of this projectile */
  getCurrentAngle(): number {
    const body = this.body as Phaser.Physics.Arcade.Body;
    return Math.atan2(body.velocity.y, body.velocity.x);
  }

  static findNearestEnemy(player: Player, enemies: Phaser.Physics.Arcade.Group): Enemy | null {
    let nearest: Enemy | null = null;
    let nearestDistance = Infinity;

    enemies.getChildren().forEach((gameObject) => {
      const enemy = gameObject as Enemy;
      if (!enemy.active) return;
      const distance = Phaser.Math.Distance.Between(
        player.x, player.y, enemy.x, enemy.y
      );
      if (distance < nearestDistance) {
        nearestDistance = distance;
        nearest = enemy;
      }
    });

    return nearest;
  }

  static findNearestEnemyFrom(
    x: number,
    y: number,
    enemies: Phaser.Physics.Arcade.Group,
    exclude: Set<Enemy>,
    maxRange: number = Infinity
  ): Enemy | null {
    let nearest: Enemy | null = null;
    let nearestDistance = Infinity;

    enemies.getChildren().forEach((gameObject) => {
      const enemy = gameObject as Enemy;
      if (!enemy.active || exclude.has(enemy)) return;
      const distance = Phaser.Math.Distance.Between(x, y, enemy.x, enemy.y);
      if (distance < nearestDistance && distance <= maxRange) {
        nearestDistance = distance;
        nearest = enemy;
      }
    });

    return nearest;
  }

  bounceToEnemy(enemy: Enemy): void {
    this.hitEnemies.add(enemy);
    this.bounceCount--;
    
    // Increase speed with each bounce
    this.speed *= Projectile.BOUNCE_SPEED_MULTIPLIER;
    
    // Calculate angle to enemy with slight prediction
    const enemyVelX = (enemy.body as Phaser.Physics.Arcade.Body)?.velocity?.x || 0;
    const enemyVelY = (enemy.body as Phaser.Physics.Arcade.Body)?.velocity?.y || 0;
    const distToEnemy = Phaser.Math.Distance.Between(this.x, this.y, enemy.x, enemy.y);
    const timeToReach = distToEnemy / this.speed;
    
    // Predict where enemy will be
    const predictedX = enemy.x + enemyVelX * timeToReach * 0.5;
    const predictedY = enemy.y + enemyVelY * timeToReach * 0.5;
    
    const angle = Phaser.Math.Angle.Between(this.x, this.y, predictedX, predictedY);
    
    this.setVelocity(
      Math.cos(angle) * this.speed,
      Math.sin(angle) * this.speed
    );
    this.setRotation(angle);
  }
}

export class Weapon {
  scene: Phaser.Scene;
  player: Player;
  projectileGroup: Phaser.Physics.Arcade.Group;
  enemyGroup: Phaser.Physics.Arcade.Group;
  gemSystem: GemSystem;
  fireTimer: Phaser.Time.TimerEvent;
  private currentFireRate: number;

  constructor(
    scene: Phaser.Scene,
    player: Player,
    projectileGroup: Phaser.Physics.Arcade.Group,
    enemyGroup: Phaser.Physics.Arcade.Group,
    gemSystem: GemSystem
  ) {
    this.scene = scene;
    this.player = player;
    this.projectileGroup = projectileGroup;
    this.enemyGroup = enemyGroup;
    this.gemSystem = gemSystem;

    // Get initial stats from gem system
    const stats = this.gemSystem.getComputedStats();
    this.currentFireRate = stats.fireRate;

    // Start auto-firing
    this.fireTimer = scene.time.addEvent({
      delay: this.currentFireRate,
      callback: this.fire,
      callbackScope: this,
      loop: true
    });

    // Listen for gem changes to update fire rate
    this.gemSystem.onGemChange(() => this.updateFireRate());
  }

  private updateFireRate(): void {
    const stats = this.gemSystem.getComputedStats();
    if (stats.fireRate !== this.currentFireRate) {
      this.currentFireRate = stats.fireRate;
      this.fireTimer.remove();
      this.fireTimer = this.scene.time.addEvent({
        delay: this.currentFireRate,
        callback: this.fire,
        callbackScope: this,
        loop: true
      });
    }
  }

  fire(): void {
    if (!this.player || !this.player.active) return;

    // Get current stats from gem system
    const stats = this.gemSystem.getComputedStats();
    const attackGem = this.gemSystem.getAttackGem();
    
    if (!attackGem) return;

    const nearestEnemy = Projectile.findNearestEnemy(this.player, this.enemyGroup);

    if (nearestEnemy) {
      const distance = Phaser.Math.Distance.Between(
        this.player.x, this.player.y, nearestEnemy.x, nearestEnemy.y
      );

      if (distance <= stats.range) {
        const baseAngle = Phaser.Math.Angle.Between(
          this.player.x, this.player.y, nearestEnemy.x, nearestEnemy.y
        );

        // Fire multiple projectiles in a spread pattern
        const spreadAngle = 0.15;
        const startOffset = -((stats.projectileCount - 1) / 2) * spreadAngle;

        for (let i = 0; i < stats.projectileCount; i++) {
          const angle = baseAngle + startOffset + (i * spreadAngle);
          const projectile = new Projectile(
            this.scene,
            this.player.x,
            this.player.y,
            attackGem.getProjectileTextureKey(),
            stats.projectileSpeed
          );
          projectile.damage = stats.damage;
          projectile.bounceCount = stats.bounceCount;
          projectile.forkCount = stats.forkCount;
          projectile.pierceCount = stats.pierceCount;
          this.projectileGroup.add(projectile);
          projectile.fireAtAngle(angle);
        }
      }
    }
  }
}
