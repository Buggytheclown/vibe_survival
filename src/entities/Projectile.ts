import Phaser from 'phaser';
import { Player } from './Player';
import { Enemy } from './Enemy';
import { calculateDotDps } from '../utils/combat';

/** Stats interface for projectile creation */
export interface ProjectileStats {
  damage: number;
  bounceCount: number;
  forkCount: number;
  pierceCount: number;
  range: number;
  // Poison
  poisonEnabled: boolean;
  poisonDuration: number;
  poisonBaseDuration: number;
  poisonDamageMultiplier: number;
  // Ignite
  igniteEnabled: boolean;
  igniteDuration: number;
  igniteBaseDuration: number;
  igniteDamageMultiplier: number;
  igniteExplosionRadius: number;
  igniteExplosionDamage: number;
  // DOT multiplier
  dotDamageMultiplier: number;
}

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

  // Poison support
  poisonEnabled: boolean = false;
  poisonDuration: number = 0;           // Final duration (with duration multipliers)
  poisonBaseDuration: number = 0;       // Base duration (for DPS calculation)
  poisonDamageMultiplier: number = 1;   // Total damage = hit damage * this
  sourceRange: number = 0;

  // Ignite support
  igniteEnabled: boolean = false;
  igniteDuration: number = 0;           // Final duration (with duration multipliers)
  igniteBaseDuration: number = 0;       // Base duration (for DPS calculation)
  igniteDamageMultiplier: number = 1;   // Total damage = hit damage * this
  igniteExplosionRadius: number = 80;   // Explosion radius on death
  igniteExplosionDamage: number = 0.5;  // Explosion damage as % of remaining ignite damage

  // DoT damage multiplier (Efficacy)
  dotDamageMultiplier: number = 1;      // Multiplier for all damage over time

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

  /** Create a projectile with all stats from GemSystem computed stats */
  static fromStats(
    scene: Phaser.Scene,
    x: number,
    y: number,
    textureKey: string,
    speed: number,
    stats: ProjectileStats
  ): Projectile {
    const p = new Projectile(scene, x, y, textureKey, speed);
    p.damage = stats.damage;
    p.bounceCount = stats.bounceCount;
    p.forkCount = stats.forkCount;
    p.pierceCount = stats.pierceCount;
    // Poison settings
    p.poisonEnabled = stats.poisonEnabled;
    p.poisonDuration = stats.poisonDuration;
    p.poisonBaseDuration = stats.poisonBaseDuration;
    p.poisonDamageMultiplier = stats.poisonDamageMultiplier;
    p.sourceRange = stats.range;
    // Ignite settings
    p.igniteEnabled = stats.igniteEnabled;
    p.igniteDuration = stats.igniteDuration;
    p.igniteBaseDuration = stats.igniteBaseDuration;
    p.igniteDamageMultiplier = stats.igniteDamageMultiplier;
    p.igniteExplosionRadius = stats.igniteExplosionRadius;
    p.igniteExplosionDamage = stats.igniteExplosionDamage;
    // DOT multiplier
    p.dotDamageMultiplier = stats.dotDamageMultiplier;
    return p;
  }

  /** Create a forked copy of this projectile (inherits all properties) */
  fork(scene: Phaser.Scene): Projectile {
    const forked = new Projectile(scene, this.x, this.y, this.textureKey, this.speed);
    forked.damage = this.damage;
    forked.bounceCount = this.bounceCount;
    forked.forkCount = this.forkCount - 1;
    forked.pierceCount = this.pierceCount;
    // Poison settings
    forked.poisonEnabled = this.poisonEnabled;
    forked.poisonDuration = this.poisonDuration;
    forked.poisonBaseDuration = this.poisonBaseDuration;
    forked.poisonDamageMultiplier = this.poisonDamageMultiplier;
    forked.sourceRange = this.sourceRange;
    // Ignite settings
    forked.igniteEnabled = this.igniteEnabled;
    forked.igniteDuration = this.igniteDuration;
    forked.igniteBaseDuration = this.igniteBaseDuration;
    forked.igniteDamageMultiplier = this.igniteDamageMultiplier;
    forked.igniteExplosionRadius = this.igniteExplosionRadius;
    forked.igniteExplosionDamage = this.igniteExplosionDamage;
    // DOT multiplier
    forked.dotDamageMultiplier = this.dotDamageMultiplier;
    // Copy hit enemies so forked projectiles don't hit the same enemy
    this.hitEnemies.forEach(e => forked.hitEnemies.add(e));
    return forked;
  }

  /** Apply damage to enemy, respecting poison/ignite settings */
  applyDamageToEnemy(enemy: Enemy): boolean {
    if (this.poisonEnabled && this.poisonBaseDuration > 0) {
      const poisonDps = calculateDotDps(
        this.damage,
        this.poisonDamageMultiplier,
        this.poisonBaseDuration,
        this.dotDamageMultiplier
      );
      enemy.applyPoison(poisonDps, this.poisonDuration, this.sourceRange);
      return false; // Poison doesn't immediately kill
    } else if (this.igniteEnabled && this.igniteBaseDuration > 0) {
      const igniteDps = calculateDotDps(
        this.damage,
        this.igniteDamageMultiplier,
        this.igniteBaseDuration,
        this.dotDamageMultiplier
      );
      enemy.applyIgnite(
        igniteDps, 
        this.igniteDuration, 
        this.igniteExplosionRadius, 
        this.igniteExplosionDamage
      );
      return false; // Ignite doesn't immediately kill
    } else {
      // Direct damage
      return enemy.takeDamage(this.damage);
    }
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
