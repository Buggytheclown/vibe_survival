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

    // Random angle around player
    const angle = Phaser.Math.FloatBetween(0, Math.PI * 2);
    const distance = Phaser.Math.FloatBetween(this.minSpawnRadius, this.spawnRadius);

    const x = player.x + Math.cos(angle) * distance;
    const y = player.y + Math.sin(angle) * distance;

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
    if (this.spawnInterval > 500) {
      this.setSpawnInterval(this.spawnInterval - 100);
    }
    if (this.maxEnemies < 100) {
      this.maxEnemies += 5;
    }
  }
}
