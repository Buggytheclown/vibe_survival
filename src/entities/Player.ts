import Phaser from 'phaser';

interface PlayerCursors {
  up: Phaser.Input.Keyboard.Key;
  down: Phaser.Input.Keyboard.Key;
  left: Phaser.Input.Keyboard.Key;
  right: Phaser.Input.Keyboard.Key;
}

type PlayerAnimState = 'idle' | 'walk';

export class Player extends Phaser.Physics.Arcade.Sprite {
  private static readonly SPRITE_SCALE = 0.75;
  private static readonly FRAME_WIDTH = 39;
  private static readonly FRAME_HEIGHT = 75;
  private static textureLoaded: boolean = false;
  private static animationsCreated: boolean = false;
  
  declare body: Phaser.Physics.Arcade.Body;
  
  speed: number;
  maxHealth: number;
  health: number;
  magnetRange: number;
  cursors: PlayerCursors;
  private animState: PlayerAnimState = 'idle';
  private isInvincible: boolean = false;
  private readonly invincibilityDuration: number = 1000; // 1 second of i-frames

  /** Call this in scene preload() to load player sprite */
  static preload(scene: Phaser.Scene): void {
    if (Player.textureLoaded) return;
    Player.textureLoaded = true;

    // Load the novice hero sprite sheet (8 frames, 1 row)
    scene.load.spritesheet('player-sprite', 'assets/novice_hero.png', {
      frameWidth: Player.FRAME_WIDTH,
      frameHeight: Player.FRAME_HEIGHT,
    });
  }

  private static createAnimations(scene: Phaser.Scene): void {
    if (Player.animationsCreated) return;
    Player.animationsCreated = true;

    // Idle animation - use first frame only (standing still)
    scene.anims.create({
      key: 'player-idle',
      frames: scene.anims.generateFrameNumbers('player-sprite', { start: 0, end: 0 }),
      frameRate: 1,
      repeat: -1
    });

    // Walk animation - use frames 0-6 (7 frames total, frameTotal=8 includes __BASE)
    scene.anims.create({
      key: 'player-walk',
      frames: scene.anims.generateFrameNumbers('player-sprite', { start: 0, end: 6 }),
      frameRate: 10,
      repeat: -1
    });
  }

  constructor(scene: Phaser.Scene, x: number, y: number) {
    // Create texture if not exists
    Player.preload(scene);

    super(scene, x, y, 'player-sprite');

    // Create animations
    Player.createAnimations(scene);

    // Add to scene and enable physics
    scene.add.existing(this);
    scene.physics.add.existing(this);

    // Scale the sprite
    this.setScale(Player.SPRITE_SCALE);

    // Player properties
    this.speed = 200;
    this.maxHealth = 10;
    this.health = this.maxHealth;
    this.magnetRange = 100;
    this.setCollideWorldBounds(false);
    this.setDepth(10);

    // Adjust physics body to match scaled sprite
    const body = this.body as Phaser.Physics.Arcade.Body;
    body.setSize(Player.FRAME_WIDTH * 0.6, Player.FRAME_HEIGHT * 0.5);
    body.setOffset(Player.FRAME_WIDTH * 0.2, Player.FRAME_HEIGHT * 0.45);

    // Start idle animation
    this.play('player-idle');

    // Setup WASD controls
    const keyboard = scene.input.keyboard;
    if (!keyboard) {
      throw new Error('Keyboard input not available');
    }
    
    this.cursors = {
      up: keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.W),
      down: keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.S),
      left: keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.A),
      right: keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.D)
    };
  }

  takeDamage(amount: number = 1): boolean {
    // Skip damage if invincible
    if (this.isInvincible) return false;

    this.health -= amount;
    if (this.health < 0) this.health = 0;

    // Start invincibility period
    this.isInvincible = true;
    
    // Flash/blink effect during invincibility
    const blinkTimer = this.scene.time.addEvent({
      delay: 100,
      callback: () => {
        if (this.active) {
          this.setAlpha(this.alpha === 1 ? 0.3 : 1);
        }
      },
      repeat: Math.floor(this.invincibilityDuration / 100) - 1
    });

    // End invincibility after duration
    this.scene.time.delayedCall(this.invincibilityDuration, () => {
      if (this.active) {
        this.isInvincible = false;
        this.setAlpha(1);
        blinkTimer.remove();
      }
    });

    return this.health <= 0;
  }

  private setAnimState(newState: PlayerAnimState): void {
    if (this.animState === newState) return;
    this.animState = newState;

    switch (newState) {
      case 'idle':
        this.play('player-idle', true);
        break;
      case 'walk':
        this.play('player-walk', true);
        break;
    }
  }

  update(): void {
    // Reset velocity
    this.setVelocity(0);

    // Horizontal movement (sprite faces left by default, flip for right)
    if (this.cursors.left.isDown) {
      this.setVelocityX(-this.speed);
      this.setFlipX(false);
    } else if (this.cursors.right.isDown) {
      this.setVelocityX(this.speed);
      this.setFlipX(true);
    }

    // Vertical movement
    if (this.cursors.up.isDown) {
      this.setVelocityY(-this.speed);
    } else if (this.cursors.down.isDown) {
      this.setVelocityY(this.speed);
    }

    // Normalize diagonal movement
    if (this.body.velocity.x !== 0 && this.body.velocity.y !== 0) {
      this.body.velocity.normalize().scale(this.speed);
    }

    // Update animation state
    const isMoving = this.body.velocity.x !== 0 || this.body.velocity.y !== 0;
    this.setAnimState(isMoving ? 'walk' : 'idle');
  }
}
