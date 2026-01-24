import Phaser from 'phaser';
import { Enemy } from '../entities/Enemy';
import { GameScene } from '../scenes/GameScene';

export class EnemySpawner {
  scene: GameScene;
  enemyGroup: Phaser.Physics.Arcade.Group;
  spawnRadius: number;
  minSpawnRadius: number;
  spawnTimer: Phaser.Time.TimerEvent;
  
  // Distance-based spawning parameters
  private baseSpawnInterval: number = 2000; // Slow spawn when close to camp
  private minSpawnInterval: number = 200;   // Fast spawn when far from camp
  private baseMaxEnemies: number = 10;      // Few enemies near camp
  private maxMaxEnemies: number = 80;       // Many enemies far from camp
  private maxDifficultyDistance: number = 2000; // Distance at which difficulty is maxed

  constructor(scene: GameScene, enemyGroup: Phaser.Physics.Arcade.Group) {
    this.scene = scene;
    this.enemyGroup = enemyGroup;
    this.spawnRadius = 500;
    this.minSpawnRadius = 400;

    // Start spawning with base interval
    this.spawnTimer = scene.time.addEvent({
      delay: this.baseSpawnInterval,
      callback: this.spawnEnemy,
      callbackScope: this,
      loop: true
    });
  }

  // Calculate difficulty based on player distance from camp (0 to 1)
  getDistanceDifficulty(): number {
    const player = this.scene.player;
    const camp = this.scene.camp;
    
    if (!player || !camp) return 0;
    
    const campCenter = camp.getCampCenter();
    const distance = Phaser.Math.Distance.Between(
      player.x, player.y,
      campCenter.x, campCenter.y
    );
    
    // Normalize distance to 0-1 range, capped at maxDifficultyDistance
    return Math.min(distance / this.maxDifficultyDistance, 1);
  }

  // Get current spawn interval based on distance
  private getCurrentSpawnInterval(): number {
    const difficulty = this.getDistanceDifficulty();
    // Lerp from base (slow) to min (fast) based on difficulty
    return this.baseSpawnInterval - (this.baseSpawnInterval - this.minSpawnInterval) * difficulty;
  }

  // Get current max enemies based on distance
  private getCurrentMaxEnemies(): number {
    const difficulty = this.getDistanceDifficulty();
    // Lerp from base (few) to max (many) based on difficulty
    return Math.floor(this.baseMaxEnemies + (this.maxMaxEnemies - this.baseMaxEnemies) * difficulty);
  }

  // Update spawn rate based on player distance (call this in game update)
  updateSpawnRate(): void {
    const newInterval = this.getCurrentSpawnInterval();
    
    // Only update if interval changed significantly (avoid constant timer recreation)
    if (Math.abs(this.spawnTimer.delay - newInterval) > 50) {
      this.spawnTimer.remove();
      this.spawnTimer = this.scene.time.addEvent({
        delay: newInterval,
        callback: this.spawnEnemy,
        callbackScope: this,
        loop: true
      });
    }
  }

  spawnEnemy(): void {
    const player = this.scene.player;
    const maxEnemies = this.getCurrentMaxEnemies();
    
    if (!player || this.enemyGroup.getLength() >= maxEnemies) return;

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
}
