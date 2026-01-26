import Phaser from 'phaser';
import { Player } from './Player';
import { Enemy } from './Enemy';
import { GemSystem } from '../systems/GemSystem';
import { AoeAttackGem, AuraAttackGem, ProjectileAttackGem } from '../systems/gems/AttackGem';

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

  /** Apply damage to enemy, respecting poison/ignite settings */
  applyDamageToEnemy(enemy: Enemy): boolean {
    if (this.poisonEnabled && this.poisonBaseDuration > 0) {
      // Calculate DPS based on base duration (not extended duration)
      // This way, Increased Duration extends time but keeps same DPS = more total damage
      const totalPoisonDamage = this.damage * this.poisonDamageMultiplier;
      const baseDurationSeconds = this.poisonBaseDuration / 1000;
      // Apply dotDamageMultiplier (Efficacy) to the DPS
      const damagePerSecond = (totalPoisonDamage / baseDurationSeconds) * this.dotDamageMultiplier;
      
      // Apply poison with the calculated DPS and the extended duration
      enemy.applyPoison(damagePerSecond, this.poisonDuration, this.sourceRange);
      return false; // Poison doesn't immediately kill
    } else if (this.igniteEnabled && this.igniteBaseDuration > 0) {
      // Calculate DPS based on base duration (not extended duration)
      const totalIgniteDamage = this.damage * this.igniteDamageMultiplier;
      // Apply dotDamageMultiplier (Efficacy) to the DPS
      const damagePerSecond = totalIgniteDamage * this.dotDamageMultiplier;
      
      // Apply ignite with the calculated DPS and the extended duration
      enemy.applyIgnite(
        damagePerSecond, 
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

export class Weapon {
  scene: Phaser.Scene;
  player: Player;
  projectileGroup: Phaser.Physics.Arcade.Group;
  enemyGroup: Phaser.Physics.Arcade.Group;
  gemSystem: GemSystem;
  fireTimer: Phaser.Time.TimerEvent;
  private currentFireRate: number;
  private onAoeKillCallbacks: ((enemy: Enemy) => void)[] = [];

  // Persistent aura visual
  private auraCircle: Phaser.GameObjects.Arc | null = null;
  private auraGlow: Phaser.GameObjects.Arc | null = null;
  
  // Track enemies currently in aura radius for entry detection
  private enemiesInAura: Set<Enemy> = new Set();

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

    // Listen for gem changes to update fire rate and aura
    this.gemSystem.onGemChange(() => {
      this.updateFireRate();
      this.updateAuraVisual();
    });

    // Initial aura check
    this.updateAuraVisual();
  }

  /** Update method - call from scene update to move aura with player */
  update(): void {
    // Move aura with player
    if (this.auraCircle && this.player.active) {
      this.auraCircle.setPosition(this.player.x, this.player.y);
    }
    if (this.auraGlow && this.player.active) {
      this.auraGlow.setPosition(this.player.x, this.player.y);
    }
    
    // Check for enemies entering aura radius (only if aura gem is equipped)
    const attackGem = this.gemSystem.getAttackGem();
    if (attackGem instanceof AuraAttackGem && this.player.active) {
      this.checkAuraEntry();
    }
  }
  
  /** Check for enemies entering aura radius and hit them immediately */
  private checkAuraEntry(): void {
    const stats = this.gemSystem.getComputedStats();
    const radius = stats.radius;
    const currentEnemiesInAura = new Set<Enemy>();
    
    // Check all enemies
    this.enemyGroup.getChildren().forEach((obj) => {
      const enemy = obj as Enemy;
      if (!enemy.active) return;
      
      const dist = Phaser.Math.Distance.Between(this.player.x, this.player.y, enemy.x, enemy.y);
      
      if (dist <= radius) {
        currentEnemiesInAura.add(enemy);
        
        // If enemy wasn't in aura before, hit them immediately
        if (!this.enemiesInAura.has(enemy)) {
          this.hitEnemyInAura(enemy, stats);
        }
      }
    });
    
    // Update the set of enemies currently in aura
    this.enemiesInAura = currentEnemiesInAura;
  }
  
  /** Hit a single enemy that just entered the aura */
  private hitEnemyInAura(enemy: Enemy, stats: ReturnType<GemSystem['getComputedStats']>): void {
    const { 
      damage,
      poisonEnabled, poisonDuration, poisonBaseDuration, poisonDamageMultiplier,
      igniteEnabled, igniteDuration, igniteBaseDuration, igniteDamageMultiplier,
      igniteExplosionRadius, igniteExplosionDamage,
      range: transferRange,
      areaDamageMultiplier, dotDamageMultiplier
    } = stats;
    
    // Apply area damage multiplier (Concentrated Effect) - aura is also area damage
    const areaDamage = Math.floor(damage * areaDamageMultiplier);
    
    // Calculate poison DPS if enabled (apply both multipliers)
    let poisonDps = 0;
    if (poisonEnabled && poisonBaseDuration > 0) {
      const totalPoisonDamage = areaDamage * poisonDamageMultiplier;
      const baseDurationSeconds = poisonBaseDuration / 1000;
      poisonDps = (totalPoisonDamage / baseDurationSeconds) * dotDamageMultiplier;
    }
    
    // Calculate ignite DPS if enabled (apply both multipliers)
    let igniteDps = 0;
    if (igniteEnabled && igniteBaseDuration > 0) {
      const totalIgniteDamage = areaDamage * igniteDamageMultiplier;
      igniteDps = totalIgniteDamage * dotDamageMultiplier;
    }
    
    // Apply damage/status effects
    if (poisonEnabled) {
      enemy.applyPoison(poisonDps, poisonDuration, transferRange);
    } else if (igniteEnabled) {
      enemy.applyIgnite(igniteDps, igniteDuration, igniteExplosionRadius, igniteExplosionDamage);
    } else {
      const killed = enemy.takeDamage(areaDamage);
      if (killed) {
        this.onAoeKillCallbacks.forEach(cb => cb(enemy));
      }
    }
  }

  /** Get aura colors based on equipped support gems */
  private getAuraColors(stats: ReturnType<GemSystem['getComputedStats']>): { fill: number; stroke: number } {
    if (stats.igniteEnabled) {
      return { fill: 0x331100, stroke: 0xff6600 }; // Orange for ignite
    } else if (stats.poisonEnabled) {
      return { fill: 0x113311, stroke: 0x33ff33 }; // Green for poison
    } else {
      return { fill: 0x220033, stroke: 0x9966ff }; // Purple default
    }
  }

  /** Create or destroy aura visual based on equipped attack gem */
  private updateAuraVisual(): void {
    const attackGem = this.gemSystem.getAttackGem();
    const isAura = attackGem instanceof AuraAttackGem;
    const stats = this.gemSystem.getComputedStats();
    const colors = this.getAuraColors(stats);

    if (isAura) {
      // Create aura if it doesn't exist
      if (!this.auraCircle) {
        const radius = stats.radius;

        // Outer circle (main aura boundary)
        this.auraCircle = this.scene.add.circle(
          this.player.x, this.player.y, radius, colors.fill, 0.15
        );
        this.auraCircle.setStrokeStyle(2, colors.stroke, 0.6);
        this.auraCircle.setDepth(3);

        // Inner glow
        this.auraGlow = this.scene.add.circle(
          this.player.x, this.player.y, radius * 0.7, colors.fill, 0.1
        );
        this.auraGlow.setDepth(2);
      } else {
        // Update colors if status changed
        this.auraCircle.setFillStyle(colors.fill, 0.15);
        this.auraCircle.setStrokeStyle(2, colors.stroke, 0.6);
        if (this.auraGlow) {
          this.auraGlow.setFillStyle(colors.fill, 0.1);
        }
        // Update radius if it changed
        this.auraCircle.setRadius(stats.radius);
        if (this.auraGlow) {
          this.auraGlow.setRadius(stats.radius * 0.7);
        }
      }
    } else {
      // Destroy aura if switching away from aura gem
      this.destroyAuraVisual();
      // Clear the set of enemies in aura
      this.enemiesInAura.clear();
    }
  }

  /** Destroy the aura visual */
  private destroyAuraVisual(): void {
    if (this.auraCircle) {
      this.auraCircle.destroy();
      this.auraCircle = null;
    }
    if (this.auraGlow) {
      this.auraGlow.destroy();
      this.auraGlow = null;
    }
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

    // Handle Aura attack (continuous damage around player)
    if (attackGem instanceof AuraAttackGem) {
      this.fireAura(stats.damage, stats.radius);
      return;
    }

    // Handle AOE attack (blast at enemy location)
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
          // Ignite settings
          projectile.igniteEnabled = stats.igniteEnabled;
          projectile.igniteDuration = stats.igniteDuration;
          projectile.igniteBaseDuration = stats.igniteBaseDuration;
          projectile.igniteDamageMultiplier = stats.igniteDamageMultiplier;
          projectile.igniteExplosionRadius = stats.igniteExplosionRadius;
          projectile.igniteExplosionDamage = stats.igniteExplosionDamage;
          // DoT damage multiplier (Efficacy)
          projectile.dotDamageMultiplier = stats.dotDamageMultiplier;
          this.projectileGroup.add(projectile);
          projectile.fireAtAngle(angle);
        }
      }
    }
  }

  private fireAura(damage: number, radius: number): void {
    const stats = this.gemSystem.getComputedStats();
    
    // Pulse the existing aura visual
    this.pulseAura(radius, stats);

    // Deal damage centered on player
    this.dealAoeDamage(this.player.x, this.player.y, damage, radius, stats.range, stats);
  }

  /** Shared AOE damage logic for both Blast and Aura */
  private dealAoeDamage(
    centerX: number,
    centerY: number,
    damage: number,
    radius: number,
    transferRange: number,
    stats: ReturnType<GemSystem['getComputedStats']>
  ): void {
    const { 
      poisonEnabled, poisonDuration, poisonBaseDuration, poisonDamageMultiplier,
      igniteEnabled, igniteDuration, igniteBaseDuration, igniteDamageMultiplier,
      igniteExplosionRadius, igniteExplosionDamage,
      areaDamageMultiplier, dotDamageMultiplier
    } = stats;

    // Apply area damage multiplier (Concentrated Effect)
    const areaDamage = Math.floor(damage * areaDamageMultiplier);

    // Calculate poison DPS if enabled (apply both multipliers)
    let poisonDps = 0;
    if (poisonEnabled && poisonBaseDuration > 0) {
      const totalPoisonDamage = areaDamage * poisonDamageMultiplier;
      const baseDurationSeconds = poisonBaseDuration / 1000;
      poisonDps = (totalPoisonDamage / baseDurationSeconds) * dotDamageMultiplier;
    }

    // Calculate ignite DPS if enabled (apply both multipliers)
    let igniteDps = 0;
    if (igniteEnabled && igniteBaseDuration > 0) {
      const totalIgniteDamage = areaDamage * igniteDamageMultiplier;
      igniteDps = totalIgniteDamage * dotDamageMultiplier;
    }

    // Find and damage all enemies within radius
    this.enemyGroup.getChildren().forEach((obj) => {
      const enemy = obj as Enemy;
      if (!enemy.active) return;

      const dist = Phaser.Math.Distance.Between(centerX, centerY, enemy.x, enemy.y);

      if (dist <= radius) {
        if (poisonEnabled) {
          enemy.applyPoison(poisonDps, poisonDuration, transferRange);
        } else if (igniteEnabled) {
          enemy.applyIgnite(igniteDps, igniteDuration, igniteExplosionRadius, igniteExplosionDamage);
        } else {
          const killed = enemy.takeDamage(areaDamage);
          if (killed) {
            this.onAoeKillCallbacks.forEach(cb => cb(enemy));
          }
        }
      }
    });
  }

  /** Pulse the existing aura visual when dealing damage */
  private pulseAura(radius: number, stats: ReturnType<GemSystem['getComputedStats']>): void {
    if (!this.auraCircle) return;

    const colors = this.getAuraColors(stats);
    const strokeColor = colors.stroke;

    // Create a pulse ring that expands outward
    const pulseRing = this.scene.add.circle(
      this.player.x, this.player.y, radius * 0.5, 0x000000, 0
    );
    pulseRing.setStrokeStyle(3, strokeColor, 0.8);
    pulseRing.setDepth(4);

    // Animate pulse ring expanding and fading
    this.scene.tweens.add({
      targets: pulseRing,
      radius: radius * 1.1,
      alpha: 0,
      duration: 400,
      ease: 'Sine.easeOut',
      onComplete: () => {
        pulseRing.destroy();
      }
    });

    // Also briefly brighten the main aura
    if (this.auraCircle) {
      const originalAlpha = 0.15;
      this.auraCircle.setAlpha(0.4);
      this.scene.tweens.add({
        targets: this.auraCircle,
        alpha: originalAlpha,
        duration: 300,
        ease: 'Sine.easeOut'
      });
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

    const stats = this.gemSystem.getComputedStats();

    // Create visual blast effect with appropriate colors
    this.createBlastEffect(nearestEnemy.x, nearestEnemy.y, radius, stats);

    // Deal damage centered on enemy
    this.dealAoeDamage(nearestEnemy.x, nearestEnemy.y, damage, radius, range, stats);
  }

  private createBlastEffect(x: number, y: number, radius: number, stats: ReturnType<GemSystem['getComputedStats']>): void {
    // Create expanding circle effect with appropriate colors
    let fillColor: number;
    let strokeColor: number;
    
    if (stats.igniteEnabled) {
      fillColor = 0x331100;
      strokeColor = 0xff6600; // Orange for ignite
    } else if (stats.poisonEnabled) {
      fillColor = 0x113311;
      strokeColor = 0x33ff33; // Green for poison
    } else {
      fillColor = 0x331100;
      strokeColor = 0x663300; // Brown for normal
    }
    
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
