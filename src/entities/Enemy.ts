import Phaser from 'phaser';
import { Player } from './Player';
import { Camp } from './Camp';

type AnimationState = 'idle' | 'move' | 'hurt' | 'die';

/** Represents a single poison stack on an enemy */
export interface PoisonStack {
  damagePerSecond: number;  // Damage dealt per second (constant, not affected by duration)
  duration: number;         // Total duration in ms
  elapsed: number;          // Time elapsed in ms
  sourceRange: number;      // Range for transfer on death
}

/** Represents the ignite status on an enemy (doesn't stack, refreshes) */
export interface IgniteStatus {
  damagePerSecond: number;        // Current DPS
  duration: number;               // Total duration in ms
  elapsed: number;                // Time elapsed in ms
  explosionRadius: number;        // Explosion radius on death
  explosionDamagePercent: number; // % of remaining damage dealt as explosion
}

/** Data passed when an ignited enemy explodes */
export interface IgniteExplosionData {
  x: number;
  y: number;
  radius: number;
  damage: number;
  igniteStatus: IgniteStatus;
}

export class Enemy extends Phaser.Physics.Arcade.Sprite {
  private static animationsCreated: boolean = false;

  /** Call this in scene preload() to load enemy assets */
  // Load slime sprite sheet (2048x600, 8 columns x 3 rows = 256x200 per frame)
  static preload(scene: Phaser.Scene): void {
    scene.load.spritesheet('slime', 'assets/slime.png', {
      frameWidth: 256,
      frameHeight: 200
    });
  }

  speed: number;
  maxHealth: number;
  health: number;
  
  private hpBarBg!: Phaser.GameObjects.Graphics;
  private hpBar!: Phaser.GameObjects.Graphics;
  private animState: AnimationState = 'idle';
  private isHurt: boolean = false;
  private isDying: boolean = false;

  // Poison system
  private poisonStacks: PoisonStack[] = [];
  private poisonTint: boolean = false;
  private poisonIcon!: Phaser.GameObjects.Text;
  private enemyGroup: Phaser.Physics.Arcade.Group | null = null;
  private onPoisonDeathCallback: ((enemy: Enemy) => void) | null = null;

  // Ignite system
  private igniteStatus: IgniteStatus | null = null;
  private igniteTint: boolean = false;
  private igniteIcon!: Phaser.GameObjects.Text;
  private onIgniteDeathCallback: ((enemy: Enemy, explosionData: IgniteExplosionData) => void) | null = null;

  constructor(scene: Phaser.Scene, x: number, y: number) {
    super(scene, x, y, 'slime');

    // Create animations once
    Enemy.createAnimations(scene);

    // Add to scene and enable physics
    scene.add.existing(this);
    scene.physics.add.existing(this);

    // Scale down the sprite (256x150 is large, scale to ~40px wide)
    this.setScale(0.15);

    // Enemy properties
    this.speed = 80;
    this.maxHealth = 2;
    this.health = this.maxHealth;
    this.setDepth(5);

    // Adjust physics body to match scaled sprite
    const body = this.body as Phaser.Physics.Arcade.Body;
    body.setSize(160, 100);
    body.setOffset(48, 40);

    // Create HP bar
    this.createHealthBar();

    // Start idle animation
    this.play('slime-idle');

    // Flip sprite based on initial position relative to center
    this.updateFacing(0);
  }

  private createHealthBar(): void {
    const barWidth = 32;
    const barHeight = 4;
    const barY = -16;

    // Background (dark)
    this.hpBarBg = this.scene.add.graphics();
    this.hpBarBg.fillStyle(0x000000, 0.7);
    this.hpBarBg.fillRect(-barWidth / 2, barY, barWidth, barHeight);
    this.hpBarBg.setDepth(6);

    // Health bar (cyan to match slime)
    this.hpBar = this.scene.add.graphics();
    this.hpBar.setDepth(7);
    this.updateHealthBar();
  }

  private updateHealthBar(): void {
    const barWidth = 30;
    const barHeight = 2;
    const barY = -15;
    const healthPercent = this.health / this.maxHealth;

    this.hpBar.clear();
    // Use a blue-ish color to match the slime
    this.hpBar.fillStyle(0x5dade2, 1);
    this.hpBar.fillRect(-barWidth / 2, barY, barWidth * healthPercent, barHeight);
  }

  private updateFacing(velocityX: number): void {
    // Flip sprite based on movement direction
    if (velocityX < -5) {
      this.setFlipX(true);
    } else if (velocityX > 5) {
      this.setFlipX(false);
    }
  }

  private setAnimState(newState: AnimationState): void {
    if (this.animState === newState) return;
    if (this.isDying && newState !== 'die') return; // Allow 'die' state even when isDying is set
    if (this.isHurt && newState !== 'die') return; // Don't interrupt hurt animation

    this.animState = newState;

    switch (newState) {
      case 'idle':
        this.play('slime-idle', true);
        break;
      case 'move':
        this.play('slime-move', true);
        break;
      case 'hurt':
        this.isHurt = true;
        this.play('slime-hurt', true);
        this.once('animationcomplete', () => {
          this.isHurt = false;
          if (this.active && !this.isDying) {
            this.setAnimState('idle');
          }
        });
        break;
      case 'die':
        this.isDying = true;
        // Remove HP bar and status icons immediately on death
        if (this.hpBarBg) {
          this.hpBarBg.destroy();
          this.hpBarBg = null!;
        }
        if (this.hpBar) {
          this.hpBar.destroy();
          this.hpBar = null!;
        }
        if (this.poisonIcon) {
          this.poisonIcon.destroy();
          this.poisonIcon = null!;
        }
        if (this.igniteIcon) {
          this.igniteIcon.destroy();
          this.igniteIcon = null!;
        }
        this.clearTint();
        this.play('slime-die', true);
        this.once('animationcomplete', () => {
          this.finishDeath();
        });
        break;
    }
  }

  update(player: Player, camp?: Camp, delta?: number): void {
    if (!player || !this.active || this.isDying) return;

    // Process poison and ignite DOT
    if (delta) {
      this.processPoisonDamage(delta);
      this.processIgniteDamage(delta);
    }

    // Calculate direction toward player
    const angle = Phaser.Math.Angle.Between(this.x, this.y, player.x, player.y);
    let targetVelX = Math.cos(angle) * this.speed;
    let targetVelY = Math.sin(angle) * this.speed;

    // If there's a camp, check if moving toward it
    if (camp) {
      const nextX = this.x + targetVelX * 0.1;
      const nextY = this.y + targetVelY * 0.1;
      
      // If next position would be inside camp, stop or redirect
      if (camp.isPositionInCamp(nextX, nextY, 10)) {
        // Stop at camp boundary - enemies cannot enter
        const dx = player.x - this.x;
        const dy = player.y - this.y;
        
        // Determine which side of camp to navigate around
        if (Math.abs(dx) > Math.abs(dy)) {
          // Try to move vertically around
          targetVelX = 0;
          targetVelY = dy > 0 ? this.speed : -this.speed;
          
          // Check if vertical movement would enter camp
          const vertNextY = this.y + targetVelY * 0.1;
          if (camp.isPositionInCamp(this.x, vertNextY, 10)) {
            targetVelY = -targetVelY; // Reverse direction
          }
        } else {
          // Try to move horizontally around
          targetVelY = 0;
          targetVelX = dx > 0 ? this.speed : -this.speed;
          
          // Check if horizontal movement would enter camp
          const horizNextX = this.x + targetVelX * 0.1;
          if (camp.isPositionInCamp(horizNextX, this.y, 10)) {
            targetVelX = -targetVelX; // Reverse direction
          }
        }
        
        // If still stuck, stop
        const finalNextX = this.x + targetVelX * 0.1;
        const finalNextY = this.y + targetVelY * 0.1;
        if (camp.isPositionInCamp(finalNextX, finalNextY, 10)) {
          targetVelX = 0;
          targetVelY = 0;
        }
      }
    }

    this.setVelocity(targetVelX, targetVelY);

    // Update facing direction
    this.updateFacing(targetVelX);

    // Update animation state based on movement
    const speed = Math.sqrt(targetVelX * targetVelX + targetVelY * targetVelY);
    if (!this.isHurt) {
      if (speed > 10) {
        this.setAnimState('move');
      } else {
        this.setAnimState('idle');
      }
    }

    // Update HP bar position
    if (this.hpBarBg && this.hpBar) {
      this.hpBarBg.setPosition(this.x, this.y);
      this.hpBar.setPosition(this.x, this.y);
    }
  }

  takeDamage(amount: number = 1): boolean {
    if (this.isDying) return false;

    this.health -= amount;
    this.updateHealthBar();

    if (this.health <= 0) {
      // Set dying flag FIRST to prevent infinite recursion from chain explosions
      this.isDying = true;
      // Trigger ignite explosion before finishing death
      this.triggerIgniteExplosion();
      // Transfer poison before dying
      this.transferPoisonOnDeath();
      // Play death animation
      this.setAnimState('die');
      this.setVelocity(0, 0);
      return true;
    } else {
      // Play hurt animation
      this.setAnimState('hurt');
      // Flash tint effect (but restore correct tint after)
      this.setTint(0xffffff);
      this.scene.time.delayedCall(100, () => {
        if (this.active) {
          if (this.igniteTint) {
            this.setTint(0xff6600);
          } else if (this.poisonTint) {
            this.setTint(0x88ff88);
          } else {
            this.clearTint();
          }
        }
      });
    }
    return false;
  }

  private finishDeath(): void {
    if (this.hpBarBg) this.hpBarBg.destroy();
    if (this.hpBar) this.hpBar.destroy();
    if (this.poisonIcon) this.poisonIcon.destroy();
    if (this.igniteIcon) this.igniteIcon.destroy();
    this.destroy();
  }

  /** Check if enemy is currently dying */
  getIsDying(): boolean {
    return this.isDying;
  }

  destroyEnemy(): void {
    // If not already dying, play death animation
    if (!this.isDying) {
      this.setAnimState('die');
      this.setVelocity(0, 0);
    }
  }

  // ============================================
  // Poison System
  // ============================================

  /** Set reference to enemy group for poison transfer on death */
  setEnemyGroup(group: Phaser.Physics.Arcade.Group): void {
    this.enemyGroup = group;
  }

  /** Set callback for when enemy dies from poison DOT */
  onPoisonDeath(callback: (enemy: Enemy) => void): void {
    this.onPoisonDeathCallback = callback;
  }

  /** Apply a new poison stack to this enemy */
  /** Apply a new poison stack to this enemy
   * @param damagePerSecond - Damage dealt per second (constant rate)
   * @param duration - How long this poison lasts in ms
   * @param sourceRange - Range for transfer on death
   */
  applyPoison(damagePerSecond: number, duration: number, sourceRange: number): void {
    if (this.isDying) return;

    this.poisonStacks.push({
      damagePerSecond: damagePerSecond,
      duration: duration,
      elapsed: 0,
      sourceRange: sourceRange
    });

    // Show poison visual effect
    this.updatePoisonVisuals();
  }

  /** Get current poison stack count */
  getPoisonStackCount(): number {
    return this.poisonStacks.length;
  }

  /** Process poison DOT damage each frame */
  processPoisonDamage(delta: number): void {
    if (this.isDying || this.poisonStacks.length === 0) return;

    let totalTickDamage = 0;

    // Process each stack
    for (const stack of this.poisonStacks) {
      stack.elapsed += delta;
      
      // Calculate damage for this tick using constant DPS
      // damagePerSecond is constant, delta is in ms
      const damageThisTick = (stack.damagePerSecond / 1000) * delta;
      totalTickDamage += damageThisTick;
    }

    // Remove expired stacks
    this.poisonStacks = this.poisonStacks.filter(s => s.elapsed < s.duration);

    // Apply accumulated damage
    if (totalTickDamage > 0) {
      this.takePoisonDamage(totalTickDamage);
    }

    // Update visuals
    this.updatePoisonVisuals();
  }

  /** Take damage from poison (doesn't trigger hurt animation) */
  private takePoisonDamage(amount: number): void {
    if (this.isDying) return;

    this.health -= amount;
    this.updateHealthBar();

    if (this.health <= 0) {
      // Set dying flag FIRST to prevent infinite recursion from chain explosions
      this.isDying = true;
      // Trigger ignite explosion before finishing death
      this.triggerIgniteExplosion();
      // Transfer poison before dying
      this.transferPoisonOnDeath();
      
      // Notify poison death callback
      if (this.onPoisonDeathCallback) {
        this.onPoisonDeathCallback(this);
      }

      // Play death animation
      this.setAnimState('die');
      this.setVelocity(0, 0);
    }
  }

  /** Transfer remaining poison stacks to nearest enemy on death */
  private transferPoisonOnDeath(): void {
    if (this.poisonStacks.length === 0 || !this.enemyGroup) return;

    // Find max source range among stacks
    const maxRange = Math.max(...this.poisonStacks.map(s => s.sourceRange));

    // Find nearest enemy within range, preferring those without poison
    const enemies = this.enemyGroup.getChildren() as Enemy[];
    let nearestUnpoisoned: Enemy | null = null;
    let nearestUnpoisonedDistance = Infinity;
    let nearestAny: Enemy | null = null;
    let nearestAnyDistance = Infinity;

    for (const enemy of enemies) {
      if (!enemy.active || enemy === this || enemy.getIsDying()) continue;

      const distance = Phaser.Math.Distance.Between(this.x, this.y, enemy.x, enemy.y);
      if (distance > maxRange) continue;

      // Track nearest enemy without poison
      if (enemy.getPoisonStackCount() === 0 && distance < nearestUnpoisonedDistance) {
        nearestUnpoisonedDistance = distance;
        nearestUnpoisoned = enemy;
      }

      // Also track nearest enemy regardless of poison
      if (distance < nearestAnyDistance) {
        nearestAnyDistance = distance;
        nearestAny = enemy;
      }
    }

    // Prefer unpoisoned enemy, fallback to any enemy
    const targetEnemy = nearestUnpoisoned || nearestAny;

    // Transfer stacks if enemy found
    if (targetEnemy) {
      for (const stack of this.poisonStacks) {
        // Transfer remaining duration with same DPS
        const remainingDuration = stack.duration - stack.elapsed;

        if (remainingDuration > 0) {
          // Same DPS, just remaining time
          targetEnemy.applyPoison(stack.damagePerSecond, remainingDuration, stack.sourceRange);
        }
      }
    }
    // If no enemy found, stacks are lost

    // Clear our stacks
    this.poisonStacks = [];
  }

  /** Update poison visual effects */
  private updatePoisonVisuals(): void {
    if (this.isDying) return;
    
    const isPoisoned = this.poisonStacks.length > 0;

    // Toggle green tint (only if not ignited)
    if (isPoisoned && !this.poisonTint && !this.igniteTint) {
      this.setTint(0x88ff88);
      this.poisonTint = true;
    } else if (!isPoisoned && this.poisonTint) {
      if (this.igniteTint) {
        this.setTint(0xff6600);
      } else {
        this.clearTint();
      }
      this.poisonTint = false;
    }

    // Update poison icon
    if (isPoisoned) {
      if (!this.poisonIcon) {
        this.poisonIcon = this.scene.add.text(0, 0, '☠️', {
          fontSize: '10px'
        });
        this.poisonIcon.setDepth(8);
      }
      this.poisonIcon.setPosition(this.x + 12, this.y - 20);
      this.poisonIcon.setText(`☠️${this.poisonStacks.length}`);
      this.poisonIcon.setVisible(true);
    } else if (this.poisonIcon) {
      this.poisonIcon.setVisible(false);
    }
  }

  // ============================================
  // Ignite System
  // ============================================

  /** Set callback for when ignited enemy dies (for explosion handling) */
  onIgniteDeath(callback: (enemy: Enemy, explosionData: IgniteExplosionData) => void): void {
    this.onIgniteDeathCallback = callback;
  }

  /** Apply or refresh ignite on this enemy */
  applyIgnite(damagePerSecond: number, duration: number, explosionRadius: number, explosionDamagePercent: number): void {
    if (this.isDying) return;

    // Ignite doesn't stack - it refreshes/upgrades
    // Take the higher DPS and reset duration
    if (this.igniteStatus) {
      this.igniteStatus.damagePerSecond = Math.max(this.igniteStatus.damagePerSecond, damagePerSecond);
      this.igniteStatus.duration = duration;
      this.igniteStatus.elapsed = 0;
      this.igniteStatus.explosionRadius = Math.max(this.igniteStatus.explosionRadius, explosionRadius);
      this.igniteStatus.explosionDamagePercent = Math.max(this.igniteStatus.explosionDamagePercent, explosionDamagePercent);
    } else {
      this.igniteStatus = {
        damagePerSecond,
        duration,
        elapsed: 0,
        explosionRadius,
        explosionDamagePercent
      };
    }

    this.updateIgniteVisuals();
  }

  /** Check if enemy is ignited */
  isIgnited(): boolean {
    return this.igniteStatus !== null;
  }

  /** Get current ignite status (for spread on explosion) */
  getIgniteStatus(): IgniteStatus | null {
    return this.igniteStatus;
  }

  /** Process ignite DOT damage each frame */
  private processIgniteDamage(delta: number): void {
    if (this.isDying || !this.igniteStatus) return;

    this.igniteStatus.elapsed += delta;

    // Calculate damage for this tick
    const damageThisTick = (this.igniteStatus.damagePerSecond / 1000) * delta;

    // Check if ignite expired
    if (this.igniteStatus.elapsed >= this.igniteStatus.duration) {
      this.igniteStatus = null;
      this.updateIgniteVisuals();
      return;
    }

    // Apply damage
    if (damageThisTick > 0) {
      this.takeIgniteDamage(damageThisTick);
    }

    // Update visuals (position icons)
    this.updateIgniteVisuals();
  }

  /** Take damage from ignite (doesn't trigger hurt animation) */
  private takeIgniteDamage(amount: number): void {
    if (this.isDying) return;

    this.health -= amount;
    this.updateHealthBar();

    if (this.health <= 0) {
      // Set dying flag FIRST to prevent infinite recursion from chain explosions
      this.isDying = true;
      
      // Trigger explosion before finishing death
      this.triggerIgniteExplosion();
      
      // Also transfer poison if applicable
      this.transferPoisonOnDeath();

      // Play death animation
      this.setAnimState('die');
      this.setVelocity(0, 0);
    }
  }

  /** Trigger ignite explosion on death */
  private triggerIgniteExplosion(): void {
    if (!this.igniteStatus || !this.onIgniteDeathCallback) return;

    // Calculate remaining ignite damage
    const remainingTime = this.igniteStatus.duration - this.igniteStatus.elapsed;
    const remainingDamage = (this.igniteStatus.damagePerSecond / 1000) * remainingTime;
    const explosionDamage = remainingDamage * this.igniteStatus.explosionDamagePercent;

    // Create a fresh ignite status for spreading (reset elapsed time)
    const spreadIgniteStatus: IgniteStatus = {
      ...this.igniteStatus,
      elapsed: 0
    };

    // Notify callback to handle explosion + ignite spread
    this.onIgniteDeathCallback(this, {
      x: this.x,
      y: this.y,
      radius: this.igniteStatus.explosionRadius,
      damage: explosionDamage,
      igniteStatus: spreadIgniteStatus
    });
  }

  /** Update ignite visual effects */
  private updateIgniteVisuals(): void {
    if (this.isDying) return;
    
    const isIgnited = this.igniteStatus !== null;

    // Toggle orange tint (ignite takes priority over poison visually)
    if (isIgnited && !this.igniteTint) {
      this.setTint(0xff6600);
      this.igniteTint = true;
    } else if (!isIgnited && this.igniteTint) {
      if (this.poisonTint) {
        this.setTint(0x88ff88);
      } else {
        this.clearTint();
      }
      this.igniteTint = false;
    }

    // Update ignite icon
    if (isIgnited) {
      if (!this.igniteIcon) {
        this.igniteIcon = this.scene.add.text(0, 0, '🔥', {
          fontSize: '10px'
        });
        this.igniteIcon.setDepth(8);
      }
      // Position on the left side (poison is on the right)
      this.igniteIcon.setPosition(this.x - 20, this.y - 20);
      this.igniteIcon.setVisible(true);
    } else if (this.igniteIcon) {
      this.igniteIcon.setVisible(false);
    }
  }

  private static createAnimations(scene: Phaser.Scene): void {
    if (Enemy.animationsCreated) return;
    Enemy.animationsCreated = true;

    scene.anims.create({
      key: 'slime-idle',
      frames: scene.anims.generateFrameNumbers('slime', { start: 0, end: 7 }),
      frameRate: 6,
      repeat: -1
    });

    scene.anims.create({
      key: 'slime-move',
      frames: scene.anims.generateFrameNumbers('slime', { start: 0, end: 7 }),
      frameRate: 10,
      repeat: -1
    });

    scene.anims.create({
      key: 'slime-hurt',
      frames: scene.anims.generateFrameNumbers('slime', { start: 12, end: 15 }),
      frameRate: 5,
      repeat: 0
    });

    scene.anims.create({
      key: 'slime-die',
      frames: scene.anims.generateFrameNumbers('slime', { start: 16, end: 20 }),
      frameRate: 10,
      repeat: 0
    });
  }
}
