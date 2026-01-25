import Phaser from 'phaser';
import { BaseGem } from './Gem';

export interface AttackGemBaseStats {
  damage: number;
  fireRate: number;
  range: number;
  projectileSpeed: number;
}

export abstract class AttackGem extends BaseGem {
  readonly baseStats: AttackGemBaseStats;

  constructor(
    id: string,
    name: string,
    icon: string,
    baseStats: AttackGemBaseStats
  ) {
    super(id, name, icon, 'attack');
    this.baseStats = baseStats;
  }

  /** Get damage at current level */
  getDamage(): number {
    // +10% damage per level after 1
    return Math.floor(this.baseStats.damage * (1 + (this.level - 1) * 0.1));
  }

  /** Get fire rate at current level (ms between shots) */
  getFireRate(): number {
    return this.baseStats.fireRate;
  }

  /** Get range at current level */
  getRange(): number {
    return this.baseStats.range;
  }

  /** Get projectile speed */
  getProjectileSpeed(): number {
    return this.baseStats.projectileSpeed;
  }

  /** Create the projectile texture - override for custom projectiles */
  abstract createProjectileTexture(scene: Phaser.Scene): void;

  /** Get the texture key for projectiles */
  abstract getProjectileTextureKey(): string;
}

/** Arrow Attack Gem - fires arrow projectiles */
export class ArrowAttackGem extends AttackGem {
  private static textureCreated = false;

  constructor() {
    super('arrow', 'Arrow', '🏹', {
      damage: 1,
      fireRate: 1000,
      range: 300,
      projectileSpeed: 400
    });
  }

  getDescription(): string {
    return `Fires arrows at enemies. Damage: ${this.getDamage()}`;
  }

  createProjectileTexture(scene: Phaser.Scene): void {
    if (ArrowAttackGem.textureCreated || scene.textures.exists('projectile-arrow')) {
      return;
    }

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

    graphics.generateTexture('projectile-arrow', 20, 8);
    graphics.destroy();
    ArrowAttackGem.textureCreated = true;
  }

  getProjectileTextureKey(): string {
    return 'projectile-arrow';
  }
}
