import Phaser from 'phaser';
import { Player } from './Player';
import { Enemy } from './Enemy';
import { GemSystem } from '../systems/GemSystem';
import { AoeAttackGem, ProjectileAttackGem } from '../systems/gems/AttackGem';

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

  /** Apply damage to enemy, respecting poison settings */
  applyDamageToEnemy(enemy: Enemy): boolean {
    if (this.poisonEnabled) {
      // Calculate DPS based on base duration (not extended duration)
      // This way, Increased Duration extends time but keeps same DPS = more total damage
      const totalPoisonDamage = this.damage * this.poisonDamageMultiplier;
      const baseDurationSeconds = this.poisonBaseDuration / 1000;
      const damagePerSecond = totalPoisonDamage / baseDurationSeconds;
      
      // Apply poison with the calculated DPS and the extended duration
      enemy.applyPoison(damagePerSecond, this.poisonDuration, this.sourceRange);
      return false; // Poison doesn't immediately kill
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

export class Weapon {
  scene: Phaser.Scene;
  player: Player;
  projectileGroup: Phaser.Physics.Arcade.Group;
  enemyGroup: Phaser.Physics.Arcade.Group;
  gemSystem: GemSystem;
  fireTimer: Phaser.Time.TimerEvent;
  private currentFireRate: number;
  private onAoeKillCallbacks: ((enemy: Enemy) => void)[] = [];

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

  /** Register callback for when an enemy is killed by AOE attack */
  onAoeKill(callback: (enemy: Enemy) => void): void {
    this.onAoeKillCallbacks.push(callback);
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

    // Handle AOE attack
    if (attackGem instanceof AoeAttackGem) {
      this.fireBlast(stats.damage, stats.radius, stats.range);
      return;
    }

    // Handle projectile attacks
    if (attackGem instanceof ProjectileAttackGem) {
      this.fireProjectiles(attackGem, stats);
      return;
    }

    // Unknown attack gem type
    throw new Error('Invalid attack gem type');
  }

  private fireProjectiles(
    projectileGem: ProjectileAttackGem,
    stats: ReturnType<GemSystem['getComputedStats']>
  ): void {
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
            projectileGem.getTextureKey(),
            projectileGem.getProjectileSpeed()
          );
          projectile.damage = stats.damage;
          projectile.bounceCount = stats.bounceCount;
          projectile.forkCount = stats.forkCount;
          projectile.pierceCount = stats.pierceCount;
          // Poison settings
          projectile.poisonEnabled = stats.poisonEnabled;
          projectile.poisonDuration = stats.poisonDuration;
          projectile.poisonBaseDuration = stats.poisonBaseDuration;
          projectile.poisonDamageMultiplier = stats.poisonDamageMultiplier;
          projectile.sourceRange = stats.range;
          this.projectileGroup.add(projectile);
          projectile.fireAtAngle(angle);
        }
      }
    }
  }

  private fireBlast(damage: number, radius: number, range: number): void {
    // Find nearest enemy within range
    const nearestEnemy = Projectile.findNearestEnemy(this.player, this.enemyGroup);
    if (!nearestEnemy) return;

    const distance = Phaser.Math.Distance.Between(
      this.player.x, this.player.y, nearestEnemy.x, nearestEnemy.y
    );
    if (distance > range) return;

    // Center blast on the nearest enemy
    const blastX = nearestEnemy.x;
    const blastY = nearestEnemy.y;

    // Get poison stats
    const stats = this.gemSystem.getComputedStats();
    const poisonEnabled = stats.poisonEnabled;
    const poisonDuration = stats.poisonDuration;
    const poisonBaseDuration = stats.poisonBaseDuration;
    const poisonDamageMultiplier = stats.poisonDamageMultiplier;

    // Create visual blast effect (green tint if poison)
    this.createBlastEffect(blastX, blastY, radius, poisonEnabled);

    // Calculate poison DPS if enabled
    let damagePerSecond = 0;
    if (poisonEnabled && poisonBaseDuration > 0) {
      const totalPoisonDamage = damage * poisonDamageMultiplier;
      const baseDurationSeconds = poisonBaseDuration / 1000;
      damagePerSecond = totalPoisonDamage / baseDurationSeconds;
    }

    // Find and damage all enemies within radius of the blast
    this.enemyGroup.getChildren().forEach((obj) => {
      const enemy = obj as Enemy;
      if (!enemy.active) return;

      const dist = Phaser.Math.Distance.Between(blastX, blastY, enemy.x, enemy.y);

      if (dist <= radius) {
        if (poisonEnabled) {
          // Apply poison with calculated DPS
          enemy.applyPoison(damagePerSecond, poisonDuration, range);
        } else {
          // Direct damage
          const killed = enemy.takeDamage(damage);
          if (killed) {
            // Notify listeners about the kill
            this.onAoeKillCallbacks.forEach(cb => cb(enemy));
          }
        }
      }
    });
  }

  private createBlastEffect(x: number, y: number, radius: number, isPoison: boolean = false): void {
    // Create expanding circle effect (green for poison, brown for normal)
    const fillColor = isPoison ? 0x113311 : 0x331100;
    const strokeColor = isPoison ? 0x33ff33 : 0x663300;
    
    const circle = this.scene.add.circle(x, y, 0, fillColor, 0.3);
    circle.setStrokeStyle(2, strokeColor, 0.5);
    circle.setDepth(7);

    // Animate the blast expanding
    this.scene.tweens.add({
      targets: circle,
      radius: radius,
      alpha: 0,
      duration: 300,
      ease: 'Power2',
      onComplete: () => {
        circle.destroy();
      }
    });
  }
}
