import Phaser from 'phaser';
import { Player } from './Player';
import { Camp } from './Camp';

type AnimationState = 'idle' | 'move' | 'hurt' | 'die';

export class Enemy extends Phaser.Physics.Arcade.Sprite {
  private static animationsCreated: boolean = false;

  /** Call this in scene preload() to load enemy assets */
  // Load slime sprite sheet (2048x600, 8 columns x 4 rows = 256x150 per frame)
  static preload(scene: Phaser.Scene): void {
    scene.load.spritesheet('slime', 'assets/slime.png', {
      frameWidth: 256,
      frameHeight: 150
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
    if (this.isDying) return; // Don't change state while dying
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
        this.play('slime-die', true);
        this.once('animationcomplete', () => {
          this.finishDeath();
        });
        break;
    }
  }

  update(player: Player, camp?: Camp): void {
    if (!player || !this.active || this.isDying) return;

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
      // Play death animation
      this.setAnimState('die');
      this.setVelocity(0, 0);
      return true;
    } else {
      // Play hurt animation
      this.setAnimState('hurt');
      // Flash tint effect
      this.setTint(0xffffff);
      this.scene.time.delayedCall(100, () => {
        if (this.active) this.clearTint();
      });
    }
    return false;
  }

  private finishDeath(): void {
    if (this.hpBarBg) this.hpBarBg.destroy();
    if (this.hpBar) this.hpBar.destroy();
    this.destroy();
  }

  destroyEnemy(): void {
    // If not already dying, play death animation
    if (!this.isDying) {
      this.setAnimState('die');
      this.setVelocity(0, 0);
    }
  }

  private static createAnimations(scene: Phaser.Scene): void {
    if (Enemy.animationsCreated) return;
    Enemy.animationsCreated = true;

    // Row 0: Idle/bounce animation (frames 0-7) - used for both idle and move
    scene.anims.create({
      key: 'slime-idle',
      frames: scene.anims.generateFrameNumbers('slime', { start: 0, end: 7 }),
      frameRate: 6,
      repeat: -1
    });

    // Move uses same bounce animation but faster
    scene.anims.create({
      key: 'slime-move',
      frames: scene.anims.generateFrameNumbers('slime', { start: 0, end: 7 }),
      frameRate: 10,
      repeat: -1
    });

    // Row 2: Hurt animation (frames 16-23)
    scene.anims.create({
      key: 'slime-hurt',
      frames: scene.anims.generateFrameNumbers('slime', { start: 16, end: 20 }),
      frameRate: 12,
      repeat: 0
    });

    // Row 3: Die animation (frames 24-28)
    scene.anims.create({
      key: 'slime-die',
      frames: scene.anims.generateFrameNumbers('slime', { start: 24, end: 28 }),
      frameRate: 10,
      repeat: 0
    });
  }
}
