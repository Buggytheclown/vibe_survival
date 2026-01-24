import Phaser from 'phaser';
import { Enemy } from '../entities/Enemy';
import { GameScene } from '../scenes/GameScene';

export class EnemySpawner {
  scene: GameScene;
  enemyGroup: Phaser.Physics.Arcade.Group;
  spawnRadius: number;
  minSpawnRadius: number;
  spawnInterval: number;
  maxEnemies: number;
  spawnTimer: Phaser.Time.TimerEvent;

  constructor(scene: GameScene, enemyGroup: Phaser.Physics.Arcade.Group) {
    this.scene = scene;
    this.enemyGroup = enemyGroup;
    this.spawnRadius = 500;
    this.minSpawnRadius = 400;
    this.spawnInterval = 1000;
    this.maxEnemies = 50;

    // Start spawning
    this.spawnTimer = scene.time.addEvent({
      delay: this.spawnInterval,
      callback: this.spawnEnemy,
      callbackScope: this,
      loop: true
    });
  }

  spawnEnemy(): void {
    const player = this.scene.player;
    if (!player || this.enemyGroup.getLength() >= this.maxEnemies) return;

    // Don't spawn enemies if player is in the camp (safe zone)
    if (this.scene.camp && this.scene.camp.isPlayerInCamp(player.x, player.y)) {
      return;
    }

    // Random angle around player
    const angle = Phaser.Math.FloatBetween(0, Math.PI * 2);
    const distance = Phaser.Math.FloatBetween(this.minSpawnRadius, this.spawnRadius);

    let x = player.x + Math.cos(angle) * distance;
    let y = player.y + Math.sin(angle) * distance;

    // Make sure we don't spawn inside the camp
    if (this.scene.camp && this.scene.camp.isPositionInCamp(x, y, 50)) {
      // Move spawn point away from camp
      const campCenter = this.scene.camp.getCampCenter();
      const awayAngle = Phaser.Math.Angle.Between(campCenter.x, campCenter.y, x, y);
      x = campCenter.x + Math.cos(awayAngle) * (this.spawnRadius + 100);
      y = campCenter.y + Math.sin(awayAngle) * (this.spawnRadius + 100);
    }

    const enemy = new Enemy(this.scene, x, y);
    this.enemyGroup.add(enemy);
  }

  setSpawnInterval(interval: number): void {
    this.spawnInterval = Math.max(200, interval);
    this.spawnTimer.remove();
    this.spawnTimer = this.scene.time.addEvent({
      delay: this.spawnInterval,
      callback: this.spawnEnemy,
      callbackScope: this,
      loop: true
    });
  }

  increaseDifficulty(): void {
    if (this.spawnInterval > 200) {
      this.setSpawnInterval(this.spawnInterval - 200);
    }
    if (this.maxEnemies < 100) {
      this.maxEnemies += 5;
    }
  }
}
