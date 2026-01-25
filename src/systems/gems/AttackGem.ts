import Phaser from 'phaser';
import { BaseGem } from './Gem';

export interface AttackGemBaseStats {
  damage: number;
  fireRate: number;
  range: number;
}

/** Base class for all attack gems */
export abstract class AttackGem extends BaseGem {
  readonly baseStats: AttackGemBaseStats;

  constructor(
    id: string,
    name: string,
    icon: string,
    baseStats: AttackGemBaseStats,
    tags: string[] = []
  ) {
    super(id, name, icon, 'attack', tags);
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

  /** Create the visual texture */
  abstract createTexture(scene: Phaser.Scene): void;

  /** Get the texture key */
  abstract getTextureKey(): string;
}

// ============================================
// Projectile Attack Gems
// ============================================

export interface ProjectileGemStats extends AttackGemBaseStats {
  projectileSpeed: number;
}

/** Base class for projectile-based attack gems */
export abstract class ProjectileAttackGem extends AttackGem {
  declare readonly baseStats: ProjectileGemStats;

  constructor(
    id: string,
    name: string,
    icon: string,
    baseStats: ProjectileGemStats,
    tags: string[] = []
  ) {
    super(id, name, icon, baseStats, ['projectile', ...tags]);
  }

  /** Get projectile speed */
  getProjectileSpeed(): number {
    return this.baseStats.projectileSpeed;
  }
}

/** Arrow Attack Gem - fires arrow projectiles */
export class ArrowAttackGem extends ProjectileAttackGem {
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

  createTexture(scene: Phaser.Scene): void {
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

  getTextureKey(): string {
    return 'projectile-arrow';
  }
}

// ============================================
// AOE Attack Gems
// ============================================

export interface AoeGemStats extends AttackGemBaseStats {
  radius: number;
}

/** Base class for AOE-based attack gems */
export abstract class AoeAttackGem extends AttackGem {
  declare readonly baseStats: AoeGemStats;

  constructor(
    id: string,
    name: string,
    icon: string,
    baseStats: AoeGemStats,
    tags: string[] = []
  ) {
    super(id, name, icon, baseStats, ['aoe', ...tags]);
  }

  /** Get the AOE radius */
  getRadius(): number {
    return this.baseStats.radius;
  }
}

/** Blast Attack Gem - AOE explosion around the player */
export class BlastAttackGem extends AoeAttackGem {
  constructor() {
    super('blast', 'Blast', '💥', {
      damage: 1,
      fireRate: 2000,
      range: 200,
      radius: 50
    });
  }

  getDescription(): string {
    return `Explodes around player. Damage: ${this.getDamage()}, Radius: ${this.getRadius()}px`;
  }

  createTexture(scene: Phaser.Scene): void { }

  getTextureKey(): string {
    return 'projectile-blast';
  }
}

/** Aura Attack Gem - Continuous damage aura around the player */
export class AuraAttackGem extends AoeAttackGem {
  constructor() {
    super('aura', 'Aura', '🔮', {
      damage: 1,
      fireRate: 1000,  // Ticks every 1 second
      range: 300,        // Centered on player (no targeting)
      radius: 80       // Aura radius around player
    });
  }

  getDescription(): string {
    return `Damages nearby enemies. ${this.getDamage()} damage/sec, Radius: ${this.getRadius()}px`;
  }

  createTexture(scene: Phaser.Scene): void { }

  getTextureKey(): string {
    return 'aura';
  }
}
