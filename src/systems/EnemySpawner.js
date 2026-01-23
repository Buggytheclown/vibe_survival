import { Enemy } from '../entities/Enemy.js';

export class EnemySpawner {
  constructor(scene, enemyGroup) {
    this.scene = scene;
    this.enemyGroup = enemyGroup;
    this.spawnRadius = 500; // Distance from player to spawn
    this.minSpawnRadius = 400; // Minimum distance (outside camera view)
    this.spawnInterval = 1500; // ms between spawns
    this.maxEnemies = 50;

    // Start spawning
    this.spawnTimer = scene.time.addEvent({
      delay: this.spawnInterval,
      callback: this.spawnEnemy,
      callbackScope: this,
      loop: true
    });
  }

  spawnEnemy() {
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

  // Gradually increase difficulty
  increaseDifficulty() {
    if (this.spawnInterval > 500) {
      this.spawnInterval -= 100;
      this.spawnTimer.delay = this.spawnInterval;
    }
    if (this.maxEnemies < 100) {
      this.maxEnemies += 5;
    }
  }
}
