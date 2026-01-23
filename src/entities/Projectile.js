import Phaser from 'phaser';

export class Projectile extends Phaser.Physics.Arcade.Sprite {
  constructor(scene, x, y) {
    // Create projectile texture if it doesn't exist
    if (!scene.textures.exists('projectile')) {
      const graphics = scene.add.graphics();
      graphics.fillStyle(0xffd700, 1);
      graphics.fillCircle(6, 6, 6);
      // Add glow effect
      graphics.fillStyle(0xffff00, 0.3);
      graphics.fillCircle(6, 6, 8);
      graphics.generateTexture('projectile', 16, 16);
      graphics.destroy();
    }

    super(scene, x, y, 'projectile');

    scene.add.existing(this);
    scene.physics.add.existing(this);

    this.speed = 400;
    this.damage = 1;
    this.lifespan = 2000; // ms before auto-destroy
    this.setDepth(8);

    // Auto-destroy after lifespan
    scene.time.delayedCall(this.lifespan, () => {
      if (this.active) this.destroy();
    });
  }

  fire(targetX, targetY) {
    const angle = Phaser.Math.Angle.Between(this.x, this.y, targetX, targetY);
    this.setVelocity(
      Math.cos(angle) * this.speed,
      Math.sin(angle) * this.speed
    );
    this.setRotation(angle);
  }

  static findNearestEnemy(player, enemies) {
    let nearest = null;
    let nearestDistance = Infinity;

    enemies.getChildren().forEach(enemy => {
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
}

export class Weapon {
  constructor(scene, player, projectileGroup, enemyGroup) {
    this.scene = scene;
    this.player = player;
    this.projectileGroup = projectileGroup;
    this.enemyGroup = enemyGroup;
    this.fireRate = 1000; // ms between shots (2x slower)
    this.range = 300; // max targeting range

    // Start auto-firing
    this.fireTimer = scene.time.addEvent({
      delay: this.fireRate,
      callback: this.fire,
      callbackScope: this,
      loop: true
    });
  }

  fire() {
    if (!this.player || !this.player.active) return;

    const nearestEnemy = Projectile.findNearestEnemy(this.player, this.enemyGroup);
    
    if (nearestEnemy) {
      const distance = Phaser.Math.Distance.Between(
        this.player.x, this.player.y, nearestEnemy.x, nearestEnemy.y
      );

      if (distance <= this.range) {
        const projectile = new Projectile(this.scene, this.player.x, this.player.y);
        this.projectileGroup.add(projectile);
        projectile.fire(nearestEnemy.x, nearestEnemy.y);
      }
    }
  }
}
