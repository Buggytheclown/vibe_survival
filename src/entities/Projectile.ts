import Phaser from 'phaser';
import { Player } from './Player';
import { Enemy } from './Enemy';

export class Projectile extends Phaser.Physics.Arcade.Sprite {
  speed: number;
  baseSpeed: number;
  damage: number;
  lifespan: number;
  bounceCount: number;
  hitEnemies: Set<Enemy>;
  
  static readonly BOUNCE_RANGE = 250; // Max distance to bounce to next enemy
  static readonly BOUNCE_SPEED_MULTIPLIER = 1.15; // Speed boost per bounce

  constructor(scene: Phaser.Scene, x: number, y: number) {
    // Create projectile texture if it doesn't exist
    if (!scene.textures.exists('projectile')) {
      const graphics = scene.add.graphics();

      // Arrow shaft (brown wood)
      graphics.fillStyle(0x8B4513, 1);
      graphics.fillRect(2, 3, 12, 2);

      // Arrow tip (silver/gray metal)
      graphics.fillStyle(0xC0C0C0, 1);
      graphics.fillTriangle(14, 4, 20, 4, 14, 0);
      graphics.fillTriangle(14, 4, 20, 4, 14, 8);

      // Fletching (red feathers)
      graphics.fillStyle(0xe94560, 1);
      graphics.fillTriangle(0, 0, 4, 4, 0, 4);
      graphics.fillTriangle(0, 8, 4, 4, 0, 4);

      graphics.generateTexture('projectile', 20, 8);
      graphics.destroy();
    }

    super(scene, x, y, 'projectile');

    scene.add.existing(this);
    scene.physics.add.existing(this);

    this.baseSpeed = 400;
    this.speed = this.baseSpeed;
    this.damage = 1;
    this.lifespan = 2000;
    this.bounceCount = 0;
    this.hitEnemies = new Set();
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
  fireRate: number;
  baseFireRate: number;
  aspdBonus: number;
  range: number;
  damage: number;
  projectileCount: number;
  bounceCount: number;
  fireTimer: Phaser.Time.TimerEvent;

  constructor(
    scene: Phaser.Scene,
    player: Player,
    projectileGroup: Phaser.Physics.Arcade.Group,
    enemyGroup: Phaser.Physics.Arcade.Group
  ) {
    this.scene = scene;
    this.player = player;
    this.projectileGroup = projectileGroup;
    this.enemyGroup = enemyGroup;
    this.baseFireRate = 1000;
    this.fireRate = this.baseFireRate;
    this.aspdBonus = 0;
    this.range = 300;
    this.damage = 1;
    this.projectileCount = 1;
    this.bounceCount = 0;

    // Start auto-firing
    this.fireTimer = scene.time.addEvent({
      delay: this.fireRate,
      callback: this.fire,
      callbackScope: this,
      loop: true
    });
  }

  setFireRate(newRate: number): void {
    this.fireRate = Math.max(100, newRate);
    this.fireTimer.remove();
    this.fireTimer = this.scene.time.addEvent({
      delay: this.fireRate,
      callback: this.fire,
      callbackScope: this,
      loop: true
    });
  }

  addAspdBonus(bonus: number): void {
    this.aspdBonus += bonus;
    const newRate = this.baseFireRate / (1 + this.aspdBonus);
    this.setFireRate(newRate);
  }

  fire(): void {
    if (!this.player || !this.player.active) return;

    const nearestEnemy = Projectile.findNearestEnemy(this.player, this.enemyGroup);

    if (nearestEnemy) {
      const distance = Phaser.Math.Distance.Between(
        this.player.x, this.player.y, nearestEnemy.x, nearestEnemy.y
      );

      if (distance <= this.range) {
        const baseAngle = Phaser.Math.Angle.Between(
          this.player.x, this.player.y, nearestEnemy.x, nearestEnemy.y
        );

        // Fire multiple projectiles in a spread pattern
        const spreadAngle = 0.15;
        const startOffset = -((this.projectileCount - 1) / 2) * spreadAngle;

        for (let i = 0; i < this.projectileCount; i++) {
          const angle = baseAngle + startOffset + (i * spreadAngle);
          const projectile = new Projectile(this.scene, this.player.x, this.player.y);
          projectile.damage = this.damage;
          projectile.bounceCount = this.bounceCount;
          this.projectileGroup.add(projectile);
          projectile.fireAtAngle(angle);
        }
      }
    }
  }
}
