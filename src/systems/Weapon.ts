import Phaser from 'phaser';
import { Player } from '../entities/Player';
import { Enemy } from '../entities/Enemy';
import { Projectile } from '../entities/Projectile';
import { GemSystem } from './GemSystem';
import { AoeAttackGem, AuraAttackGem, ProjectileAttackGem } from './gems/AttackGem';
import { getStatusColors, StatusColors, calculateDotDps } from '../utils/combat';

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
          this.hitEnemyWithAoe(enemy, stats);
        }
      }
    });
    
    // Update the set of enemies currently in aura
    this.enemiesInAura = currentEnemiesInAura;
  }
  
  /** Hit a single enemy with AOE damage (used by aura entry and dealAoeDamage) */
  private hitEnemyWithAoe(enemy: Enemy, stats: ReturnType<GemSystem['getComputedStats']>): void {
    const { 
      damage,
      poisonEnabled, poisonDuration, poisonBaseDuration, poisonDamageMultiplier,
      igniteEnabled, igniteDuration, igniteBaseDuration, igniteDamageMultiplier,
      igniteExplosionRadius, igniteExplosionDamage,
      range: transferRange,
      areaDamageMultiplier, dotDamageMultiplier
    } = stats;
    
    // Apply area damage multiplier (Concentrated Effect)
    const areaDamage = Math.floor(damage * areaDamageMultiplier);
    
    // Apply damage/status effects
    if (poisonEnabled && poisonBaseDuration > 0) {
      const poisonDps = calculateDotDps(areaDamage, poisonDamageMultiplier, poisonBaseDuration, dotDamageMultiplier);
      enemy.applyPoison(poisonDps, poisonDuration, transferRange);
    } else if (igniteEnabled && igniteBaseDuration > 0) {
      const igniteDps = calculateDotDps(areaDamage, igniteDamageMultiplier, igniteBaseDuration, dotDamageMultiplier);
      enemy.applyIgnite(igniteDps, igniteDuration, igniteExplosionRadius, igniteExplosionDamage);
    } else {
      const killed = enemy.takeDamage(areaDamage);
      if (killed) {
        this.onAoeKillCallbacks.forEach(cb => cb(enemy));
      }
    }
  }

  /** Create or destroy aura visual based on equipped attack gem */
  private updateAuraVisual(): void {
    const attackGem = this.gemSystem.getAttackGem();
    const isAura = attackGem instanceof AuraAttackGem;
    const stats = this.gemSystem.getComputedStats();
    const colors = getStatusColors(stats);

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
      this.fireAura(stats.radius);
      return;
    }

    // Handle AOE attack (blast at enemy location)
    if (attackGem instanceof AoeAttackGem) {
      this.fireBlast(stats.radius, stats.range);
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
          const projectile = Projectile.fromStats(
            this.scene,
            this.player.x,
            this.player.y,
            projectileGem.getTextureKey(),
            projectileGem.getProjectileSpeed(),
            stats
          );
          this.projectileGroup.add(projectile);
          projectile.fireAtAngle(angle);
        }
      }
    }
  }

  private fireAura(radius: number): void {
    const stats = this.gemSystem.getComputedStats();
    
    // Pulse the existing aura visual
    this.pulseAura(radius, stats);

    // Deal damage centered on player
    this.dealAoeDamage(this.player.x, this.player.y, radius, stats);
  }

  /** Shared AOE damage logic for both Blast and Aura */
  private dealAoeDamage(
    centerX: number,
    centerY: number,
    radius: number,
    stats: ReturnType<GemSystem['getComputedStats']>
  ): void {
    // Find and damage all enemies within radius
    this.enemyGroup.getChildren().forEach((obj) => {
      const enemy = obj as Enemy;
      if (!enemy.active) return;

      const dist = Phaser.Math.Distance.Between(centerX, centerY, enemy.x, enemy.y);

      if (dist <= radius) {
        this.hitEnemyWithAoe(enemy, stats);
      }
    });
  }

  /** Pulse the existing aura visual when dealing damage */
  private pulseAura(radius: number, stats: ReturnType<GemSystem['getComputedStats']>): void {
    if (!this.auraCircle) return;

    const colors = getStatusColors(stats);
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

  private fireBlast(radius: number, range: number): void {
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
    this.dealAoeDamage(nearestEnemy.x, nearestEnemy.y, radius, stats);
  }

  private createBlastEffect(x: number, y: number, radius: number, stats: ReturnType<GemSystem['getComputedStats']>): void {
    // Get colors based on status (use blast default for non-status)
    let colors: { fill: number; stroke: number };
    if (stats.igniteEnabled) {
      colors = StatusColors.ignite;
    } else if (stats.poisonEnabled) {
      colors = StatusColors.poison;
    } else {
      colors = StatusColors.blast;
    }
    
    const circle = this.scene.add.circle(x, y, 0, colors.fill, 0.3);
    circle.setStrokeStyle(2, colors.stroke, 0.5);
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
