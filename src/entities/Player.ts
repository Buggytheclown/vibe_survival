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
  private static textureCreated: boolean = false;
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

  /** Call this in scene preload() to create player sprite */
  static preload(scene: Phaser.Scene): void {
    if (Player.textureCreated) return;
    Player.textureCreated = true;

    // Create gacha-style pixel art waifu sprite sheet (4 frames idle, 4 frames walk)
    const frameWidth = 48;
    const frameHeight = 64;
    const totalFrames = 8;
    const canvas = document.createElement('canvas');
    canvas.width = frameWidth * totalFrames;
    canvas.height = frameHeight;
    const ctx = canvas.getContext('2d')!;

    // Color palette - elegant anime girl colors
    const skinColor = '#ffe4d4';
    const skinShadow = '#f5c8b8';
    const hairColor = '#ff6b9d';      // Pink hair
    const hairShadow = '#d44d7a';
    const hairHighlight = '#ffb3d1';
    const eyeColor = '#9d4edd';       // Purple eyes
    const eyeShine = '#ffffff';
    const outfitColor = '#1a1a2e';    // Dark elegant dress
    const outfitAccent = '#e94560';   // Red accent
    const outfitHighlight = '#2d2d44';

    const drawPixel = (x: number, y: number, color: string) => {
      ctx.fillStyle = color;
      ctx.fillRect(x, y, 1, 1);
    };

    const drawFrame = (frameIndex: number, offsetY: number = 0) => {
      const baseX = frameIndex * frameWidth;
      const bounce = offsetY;

      // Hair back layer (long flowing hair)
      for (let y = 12; y < 58; y++) {
        const wave = Math.sin((y + frameIndex * 2) * 0.15) * 2;
        for (let x = 8 + wave; x < 40 - wave; x++) {
          if (y < 20 || x < 14 || x > 34) {
            const shade = (y + x) % 3 === 0 ? hairShadow : hairColor;
            drawPixel(baseX + x, y + bounce, shade);
          }
        }
      }

      // Hair side strands
      for (let y = 18; y < 45; y++) {
        const sway = Math.sin((y + frameIndex * 3) * 0.2) * 1.5;
        drawPixel(baseX + 10 + sway, y + bounce, y % 2 === 0 ? hairHighlight : hairColor);
        drawPixel(baseX + 11 + sway, y + bounce, hairColor);
        drawPixel(baseX + 36 - sway, y + bounce, y % 2 === 0 ? hairHighlight : hairColor);
        drawPixel(baseX + 37 - sway, y + bounce, hairColor);
      }

      // Body/Dress
      for (let y = 28; y < 56; y++) {
        const waist = y < 38 ? 0 : (y - 38) * 0.3;
        for (let x = 18 - waist; x < 30 + waist; x++) {
          if (x >= 0 && x < frameWidth) {
            const isEdge = x === Math.floor(18 - waist) || x === Math.floor(29 + waist);
            const color = isEdge ? outfitAccent : (y % 4 === 0 ? outfitHighlight : outfitColor);
            drawPixel(baseX + x, y + bounce, color);
          }
        }
      }

      // Dress bottom frills
      for (let x = 12; x < 36; x++) {
        const frillY = 54 + Math.sin(x * 0.5 + frameIndex) * 2;
        drawPixel(baseX + x, frillY + bounce, outfitAccent);
        drawPixel(baseX + x, frillY + 1 + bounce, outfitColor);
      }

      // Arms
      for (let y = 30; y < 44; y++) {
        const armSwing = frameIndex < 4 ? 0 : Math.sin(frameIndex * 0.8) * 2;
        drawPixel(baseX + 14 + armSwing, y + bounce, skinColor);
        drawPixel(baseX + 15 + armSwing, y + bounce, skinShadow);
        drawPixel(baseX + 32 - armSwing, y + bounce, skinColor);
        drawPixel(baseX + 33 - armSwing, y + bounce, skinShadow);
      }

      // Hands
      drawPixel(baseX + 14, 44 + bounce, skinColor);
      drawPixel(baseX + 15, 44 + bounce, skinColor);
      drawPixel(baseX + 32, 44 + bounce, skinColor);
      drawPixel(baseX + 33, 44 + bounce, skinColor);

      // Head
      for (let y = 10; y < 28; y++) {
        for (let x = 16; x < 32; x++) {
          const distFromCenter = Math.abs(x - 24);
          const distFromMiddle = Math.abs(y - 19);
          if (distFromCenter + distFromMiddle * 0.6 < 10) {
            const shade = x < 24 ? skinColor : skinShadow;
            drawPixel(baseX + x, y + bounce, shade);
          }
        }
      }

      // Hair bangs (front)
      for (let y = 8; y < 16; y++) {
        for (let x = 14; x < 34; x++) {
          const bangCurve = Math.sin((x - 14) * 0.3) * 3;
          if (y < 12 + bangCurve) {
            const highlight = x % 4 === 0 ? hairHighlight : hairColor;
            drawPixel(baseX + x, y + bounce, highlight);
          }
        }
      }

      // Side hair pieces
      for (let y = 14; y < 22; y++) {
        drawPixel(baseX + 14, y + bounce, hairColor);
        drawPixel(baseX + 15, y + bounce, hairShadow);
        drawPixel(baseX + 32, y + bounce, hairColor);
        drawPixel(baseX + 33, y + bounce, hairShadow);
      }

      // Eyes
      // Left eye
      for (let y = 16; y < 21; y++) {
        for (let x = 18; x < 22; x++) {
          drawPixel(baseX + x, y + bounce, eyeColor);
        }
      }
      drawPixel(baseX + 19, 17 + bounce, eyeShine);
      drawPixel(baseX + 18, 16 + bounce, '#1a1a2e'); // Eyelash

      // Right eye  
      for (let y = 16; y < 21; y++) {
        for (let x = 26; x < 30; x++) {
          drawPixel(baseX + x, y + bounce, eyeColor);
        }
      }
      drawPixel(baseX + 27, 17 + bounce, eyeShine);
      drawPixel(baseX + 29, 16 + bounce, '#1a1a2e'); // Eyelash

      // Blush
      drawPixel(baseX + 17, 21 + bounce, '#ffb3b3');
      drawPixel(baseX + 18, 21 + bounce, '#ffb3b3');
      drawPixel(baseX + 29, 21 + bounce, '#ffb3b3');
      drawPixel(baseX + 30, 21 + bounce, '#ffb3b3');

      // Mouth (small cute smile)
      drawPixel(baseX + 23, 23 + bounce, '#d44d7a');
      drawPixel(baseX + 24, 23 + bounce, '#d44d7a');
      drawPixel(baseX + 25, 23 + bounce, '#d44d7a');

      // Hair ribbon/accessory
      drawPixel(baseX + 20, 10 + bounce, outfitAccent);
      drawPixel(baseX + 21, 9 + bounce, outfitAccent);
      drawPixel(baseX + 22, 10 + bounce, outfitAccent);
      drawPixel(baseX + 19, 11 + bounce, outfitAccent);
      drawPixel(baseX + 23, 11 + bounce, outfitAccent);

      // Legs (visible below dress)
      const legOffset = frameIndex >= 4 ? Math.sin(frameIndex * 1.5) * 3 : 0;
      for (let y = 54; y < 62; y++) {
        drawPixel(baseX + 20 - legOffset, y + bounce, skinColor);
        drawPixel(baseX + 21 - legOffset, y + bounce, skinShadow);
        drawPixel(baseX + 26 + legOffset, y + bounce, skinColor);
        drawPixel(baseX + 27 + legOffset, y + bounce, skinShadow);
      }

      // Shoes
      drawPixel(baseX + 19, 61 + bounce, outfitColor);
      drawPixel(baseX + 20, 62 + bounce, outfitColor);
      drawPixel(baseX + 21, 62 + bounce, outfitColor);
      drawPixel(baseX + 22, 61 + bounce, outfitAccent);
      drawPixel(baseX + 25, 61 + bounce, outfitAccent);
      drawPixel(baseX + 26, 62 + bounce, outfitColor);
      drawPixel(baseX + 27, 62 + bounce, outfitColor);
      drawPixel(baseX + 28, 61 + bounce, outfitColor);
    };

    // Draw idle frames (0-3) - gentle breathing animation
    for (let i = 0; i < 4; i++) {
      const breathe = Math.sin(i * Math.PI / 2) * 1;
      drawFrame(i, breathe);
    }

    // Draw walk frames (4-7) - bobbing animation
    for (let i = 4; i < 8; i++) {
      const walkBounce = Math.abs(Math.sin((i - 4) * Math.PI / 2)) * 2;
      drawFrame(i, -walkBounce);
    }

    // Scale up the pixel art
    const scaledCanvas = document.createElement('canvas');
    const scale = Player.SPRITE_SCALE;
    scaledCanvas.width = canvas.width * scale;
    scaledCanvas.height = canvas.height * scale;
    const scaledCtx = scaledCanvas.getContext('2d')!;
    scaledCtx.imageSmoothingEnabled = false;
    scaledCtx.drawImage(canvas, 0, 0, scaledCanvas.width, scaledCanvas.height);

    // Add texture to Phaser as a spritesheet
    const texture = scene.textures.addCanvas('player-sprite', scaledCanvas);
    if (!texture) return;
    
    // Add frames to the texture (8 frames)
    const scaledFrameWidth = frameWidth * scale;
    const scaledFrameHeight = frameHeight * scale;
    
    for (let i = 0; i < totalFrames; i++) {
      texture.add(i, 0, i * scaledFrameWidth, 0, scaledFrameWidth, scaledFrameHeight);
    }
  }

  private static createAnimations(scene: Phaser.Scene): void {
    if (Player.animationsCreated) return;
    Player.animationsCreated = true;

    scene.anims.create({
      key: 'player-idle',
      frames: scene.anims.generateFrameNumbers('player-sprite', { start: 0, end: 3 }),
      frameRate: 4,
      repeat: -1
    });

    scene.anims.create({
      key: 'player-walk',
      frames: scene.anims.generateFrameNumbers('player-sprite', { start: 4, end: 7 }),
      frameRate: 8,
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

    // Player properties
    this.speed = 200;
    this.maxHealth = 10;
    this.health = this.maxHealth;
    this.magnetRange = 100;
    this.setCollideWorldBounds(false);
    this.setDepth(10);

    // Adjust physics body
    const body = this.body as Phaser.Physics.Arcade.Body;
    const scale = Player.SPRITE_SCALE;
    body.setSize(48 * scale, 50 * scale);
    body.setOffset(0, 14 * scale);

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

    // Horizontal movement
    if (this.cursors.left.isDown) {
      this.setVelocityX(-this.speed);
      this.setFlipX(true);
    } else if (this.cursors.right.isDown) {
      this.setVelocityX(this.speed);
      this.setFlipX(false);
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
