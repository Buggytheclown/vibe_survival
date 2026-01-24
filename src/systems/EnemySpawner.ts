import Phaser from 'phaser';
import { Enemy } from '../entities/Enemy';
import { GameScene } from '../scenes/GameScene';

export class EnemySpawner {
  scene: GameScene;
  enemyGroup: Phaser.Physics.Arcade.Group;
  spawnRadius: number;
  minSpawnRadius: number;
  
  // Manual timing (no TimerEvent needed)
  private lastSpawnTime: number = 0;
  private stopped: boolean = false;
  
  // Distance-based spawning parameters
  private baseSpawnInterval: number = 3000; // Slow spawn when close to camp
  private minSpawnInterval: number = 100;   // Fast spawn when far from camp
  private baseMaxEnemies: number = 10;      // Few enemies near camp
  private maxMaxEnemies: number = 200;       // Many enemies far from camp
  private maxDifficultyDistance: number = 5000; // Distance at which difficulty is maxed

  constructor(scene: GameScene, enemyGroup: Phaser.Physics.Arcade.Group) {
    this.scene = scene;
    this.enemyGroup = enemyGroup;
    this.spawnRadius = 800;
    this.minSpawnRadius = 400;
    this.lastSpawnTime = scene.time.now;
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

  // Update spawn timing and spawn enemies when interval elapsed (call this in game update)
  update(): void {
    if (this.stopped) return;
    
    const now = this.scene.time.now;
    const interval = this.getCurrentSpawnInterval();
    
    if (now - this.lastSpawnTime >= interval) {
      this.spawnEnemy();
      this.lastSpawnTime = now;
    }
  }

  stop(): void {
    this.stopped = true;
  }

  private spawnEnemy(): void {
    const player = this.scene.player;
    const maxEnemies = this.getCurrentMaxEnemies();
    
    // Use countActive to only count living enemies, not destroyed ones
    if (!player || this.enemyGroup.countActive(true) >= maxEnemies) return;

    // Don't spawn enemies if player is in the camp (safe zone)
    if (this.scene.camp && this.scene.camp.isPlayerInCamp(player.x, player.y)) {
      return;
    }

    // Random angle around player
    let angle = Phaser.Math.FloatBetween(0, Math.PI * 2);
    const distance = Phaser.Math.FloatBetween(this.minSpawnRadius, this.spawnRadius);

    let x = player.x + Math.cos(angle) * distance;
    let y = player.y + Math.sin(angle) * distance;

    // Make sure we don't spawn inside the camp
    if (this.scene.camp && this.scene.camp.isPositionInCamp(x, y, 50)) {
      // Try to find a valid spawn position around the player (not in camp)
      const maxAttempts = 8;
      let foundValidPosition = false;
      
      for (let i = 0; i < maxAttempts; i++) {
        // Try different angles around the player
        angle = (angle + (Math.PI * 2 / maxAttempts)) % (Math.PI * 2);
        x = player.x + Math.cos(angle) * distance;
        y = player.y + Math.sin(angle) * distance;
        
        if (!this.scene.camp.isPositionInCamp(x, y, 50)) {
          foundValidPosition = true;
          break;
        }
      }
      
      // If all positions around player are in camp, spawn behind player (away from camp)
      if (!foundValidPosition) {
        const campCenter = this.scene.camp.getCampCenter();
        const awayFromCampAngle = Phaser.Math.Angle.Between(campCenter.x, campCenter.y, player.x, player.y);
        x = player.x + Math.cos(awayFromCampAngle) * this.spawnRadius;
        y = player.y + Math.sin(awayFromCampAngle) * this.spawnRadius;
      }
    }

    const enemy = new Enemy(this.scene, x, y);
    this.enemyGroup.add(enemy);
  }
}
