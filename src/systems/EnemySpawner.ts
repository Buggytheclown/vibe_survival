import Phaser from 'phaser';
import { Enemy, IgniteExplosionData } from '../entities/Enemy';
import { GameScene } from '../scenes/GameScene';

export class EnemySpawner {
  scene: GameScene;
  enemyGroup: Phaser.Physics.Arcade.Group;
  spawnRadius: number;
  minSpawnRadius: number;

  // Manual timing (no TimerEvent needed)
  private lastSpawnTime: number = 0;
  private stopped: boolean = false;
  
  // Callback for when enemy dies from poison
  private onPoisonDeathCallback: ((enemy: Enemy) => void) | null = null;
  // Callback for when ignited enemy dies and explodes
  private onIgniteDeathCallback: ((enemy: Enemy, explosionData: IgniteExplosionData) => void) | null = null;

  // Distance-based spawning parameters
  private baseSpawnInterval: number = 2000; // Slow spawn when close to camp
  private minSpawnInterval: number = 100;   // Fast spawn when far from camp
  private baseMaxEnemies: number = 10;      // Few enemies near camp
  private maxMaxEnemies: number = 100;       // Many enemies far from camp
  private maxDifficultyDistance: number = 5000; // Distance at which difficulty is maxed

  // Group spawning parameters
  private baseGroupSize: number = 1;        // Spawn 1 enemy at minimum difficulty
  private maxGroupSize: number = this.maxMaxEnemies / 24;         // Spawn up to 8 enemies at max difficulty
  private groupSpread: number = 80;         // How spread out the group is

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

  // Get current group size based on distance
  private getCurrentGroupSize(): number {
    const difficulty = this.getDistanceDifficulty();
    // Lerp from base to max group size, with some randomness
    const targetSize = this.baseGroupSize + (this.maxGroupSize - this.baseGroupSize) * difficulty;
    // Add slight randomness (±1)
    const variance = Math.floor(Math.random() * 3) - 1;
    return Math.max(1, Math.floor(targetSize) + variance);
  }

  // Update spawn timing and spawn enemies when interval elapsed (call this in game update)
  update(): void {
    if (this.stopped) return;

    const now = this.scene.time.now;
    const interval = this.getCurrentSpawnInterval();

    if (now - this.lastSpawnTime >= interval) {
      this.spawnEnemyGroup();
      this.lastSpawnTime = now;
    }
  }

  stop(): void {
    this.stopped = true;
  }

  /** Set callback for when an enemy dies from poison DOT */
  onPoisonDeath(callback: (enemy: Enemy) => void): void {
    this.onPoisonDeathCallback = callback;
  }

  /** Set callback for when an ignited enemy dies and explodes */
  onIgniteDeath(callback: (enemy: Enemy, explosionData: IgniteExplosionData) => void): void {
    this.onIgniteDeathCallback = callback;
  }

  // Spawn a group of enemies
  private spawnEnemyGroup(): void {
    const player = this.scene.player;
    const maxEnemies = this.getCurrentMaxEnemies();
    const currentEnemies = this.enemyGroup.countActive(true);

    // Check if we can spawn
    if (!player || currentEnemies >= maxEnemies) return;

    // Don't spawn enemies if player is in the camp (safe zone)
    if (this.scene.camp && this.scene.camp.isPlayerInCamp(player.x, player.y)) {
      return;
    }

    // Determine group spawn center point
    let angle = Phaser.Math.FloatBetween(0, Math.PI * 2);
    const distance = Phaser.Math.FloatBetween(this.minSpawnRadius, this.spawnRadius);

    let centerX = player.x + Math.cos(angle) * distance;
    let centerY = player.y + Math.sin(angle) * distance;

    // Make sure we don't spawn inside the camp
    if (this.scene.camp && this.scene.camp.isPositionInCamp(centerX, centerY, 50)) {
      // Try to find a valid spawn position around the player (not in camp)
      const maxAttempts = 8;
      let foundValidPosition = false;

      for (let i = 0; i < maxAttempts; i++) {
        angle = (angle + (Math.PI * 2 / maxAttempts)) % (Math.PI * 2);
        centerX = player.x + Math.cos(angle) * distance;
        centerY = player.y + Math.sin(angle) * distance;

        if (!this.scene.camp.isPositionInCamp(centerX, centerY, 50)) {
          foundValidPosition = true;
          break;
        }
      }

      // If all positions around player are in camp, spawn behind player (away from camp)
      if (!foundValidPosition) {
        const campCenter = this.scene.camp.getCampCenter();
        const awayFromCampAngle = Phaser.Math.Angle.Between(campCenter.x, campCenter.y, player.x, player.y);
        centerX = player.x + Math.cos(awayFromCampAngle) * this.spawnRadius;
        centerY = player.y + Math.sin(awayFromCampAngle) * this.spawnRadius;
      }
    }

    // Calculate how many enemies to spawn in this group
    const groupSize = this.getCurrentGroupSize();
    const enemiesToSpawn = Math.min(groupSize, maxEnemies - currentEnemies);

    // Spawn the group around the center point
    for (let i = 0; i < enemiesToSpawn; i++) {
      // Spread enemies in a rough cluster formation
      const offsetAngle = Phaser.Math.FloatBetween(0, Math.PI * 2);
      const offsetDistance = Phaser.Math.FloatBetween(0, this.groupSpread);

      let enemyX = centerX + Math.cos(offsetAngle) * offsetDistance;
      let enemyY = centerY + Math.sin(offsetAngle) * offsetDistance;

      // Make sure individual enemies don't spawn in camp
      if (this.scene.camp && this.scene.camp.isPositionInCamp(enemyX, enemyY, 30)) {
        // Push enemy away from camp
        const campCenter = this.scene.camp.getCampCenter();
        const pushAngle = Phaser.Math.Angle.Between(campCenter.x, campCenter.y, enemyX, enemyY);
        enemyX = centerX + Math.cos(pushAngle) * this.groupSpread;
        enemyY = centerY + Math.sin(pushAngle) * this.groupSpread;
      }

      const enemy = new Enemy(this.scene, enemyX, enemyY);
      
      // Set up poison system references
      enemy.setEnemyGroup(this.enemyGroup);
      if (this.onPoisonDeathCallback) {
        enemy.onPoisonDeath(this.onPoisonDeathCallback);
      }
      // Set up ignite death callback
      if (this.onIgniteDeathCallback) {
        enemy.onIgniteDeath(this.onIgniteDeathCallback);
      }
      
      this.enemyGroup.add(enemy);
    }
  }
}
