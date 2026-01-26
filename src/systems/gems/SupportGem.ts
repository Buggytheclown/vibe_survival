import { BaseGem } from './Gem';

export interface SupportGemBonus {
  projectileCount?: number;
  bounceCount?: number;
  forkCount?: number;
  pierceCount?: number;
  aspdBonus?: number;
  damageMultiplier?: number;
  rangeMultiplier?: number;
  radiusMultiplier?: number;
  // Poison support
  poisonConversion?: boolean;        // Convert all damage to DOT
  poisonDuration?: number;           // Base poison duration in ms
  poisonDamageMultiplier?: number;   // Total damage multiplier (e.g., 2.0 = 200% of hit damage)
  // Ignite support
  igniteConversion?: boolean;         // Convert damage to ignite DOT
  igniteDuration?: number;            // Base ignite duration in ms
  igniteDamageMultiplier?: number;    // Total damage multiplier
  igniteExplosionRadius?: number;     // Explosion radius on death
  igniteExplosionDamage?: number;     // Explosion damage as % of remaining ignite damage
  // Duration support
  durationMultiplier?: number;   // Multiplier for duration effects
  // Concentrated Effect - area damage bonus
  areaDamageMultiplier?: number;      // Multiplier for area damage only
  // Efficacy - DoT damage bonus
  dotDamageMultiplier?: number;       // Multiplier for damage over time
}

export abstract class SupportGem extends BaseGem {
  constructor(id: string, name: string, icon: string, tags: string[] = []) {
    super(id, name, icon, 'support', tags);
  }

  /** Get the bonus this support gem provides at current level */
  abstract getBonus(): SupportGemBonus;

  /** Get tags this gem adds to the linked attack when equipped */
  getAddedTags(): string[] {
    return [];
  }
}

/** Lesser Multiple Projectiles - adds additional projectiles */
export class LesserMultipleProjectilesGem extends SupportGem {
  constructor() {
    super('lmp', 'Lesser Multiple Projectiles', '🌟', ['projectile']);
  }

  getDescription(): string {
    const bonus = this.getBonus();
    const damagePercent = Math.round((1 - (bonus.damageMultiplier || 1)) * 100);
    return `+${bonus.projectileCount} projectiles, ${damagePercent}% less damage`;
  }

  getBonus(): SupportGemBonus {
    // +2 projectiles always, 15% less damage (+1% per 2 levels)
    const damageReduction = 0.15 - Math.floor((this.level - 1) / 2) * 0.01;
    return {
      projectileCount: 2,
      damageMultiplier: 1 - Math.max(0, damageReduction)
    };
  }
}

/** Greater Multiple Projectiles - adds more projectiles than LMP */
export class GreaterMultipleProjectilesGem extends SupportGem {
  constructor() {
    super('gmp', 'Greater Multiple Projectiles', '💫', ['projectile']);
  }

  getDescription(): string {
    const bonus = this.getBonus();
    const damagePercent = Math.round((1 - (bonus.damageMultiplier || 1)) * 100);
    return `+${bonus.projectileCount} projectiles, ${damagePercent}% less damage`;
  }

  getBonus(): SupportGemBonus {
    // +4 projectiles always, 35% less damage (+1% per 2 levels)
    const damageReduction = 0.35 - Math.floor((this.level - 1) / 2) * 0.01;
    return {
      projectileCount: 4,
      damageMultiplier: 1 - Math.max(0, damageReduction)
    };
  }
}

/** Chain - projectiles chain to additional enemies */
export class ChainGem extends SupportGem {
  constructor() {
    super('chain', 'Chain', '🔗', ['projectile']);
  }

  getDescription(): string {
    const bonus = this.getBonus();
    const damagePercent = Math.round((1 - (bonus.damageMultiplier || 1)) * 100);
    return `Chains +${bonus.bounceCount} times, ${damagePercent}% less damage`;
  }

  getBonus(): SupportGemBonus {
    // chains always, 30% less damage (+1% per 1 level)
    const damageReduction = 0.30 - (this.level - 1) * 0.01;
    return {
      bounceCount: 3,
      damageMultiplier: 1 - Math.max(0, damageReduction)
    };
  }
}

/** Fork - projectiles split into 2 on first hit */
export class ForkGem extends SupportGem {
  constructor() {
    super('fork', 'Fork', '🔱', ['projectile']);
  }

  getDescription(): string {
    const bonus = this.getBonus();
    const damagePercent = Math.round((1 - (bonus.damageMultiplier || 1)) * 100);
    return `Forks into 2 on first hit, ${damagePercent}% less damage`;
  }

  getBonus(): SupportGemBonus {
    // Forks into projectiles on first hit, 10% less damage (+1% per 1 level)
    const damageReduction = 0.10 - (this.level - 1) * 0.01;
    return {
      forkCount: 2,
      damageMultiplier: 1 - Math.max(0, damageReduction)
    };
  }
}

/** Pierce - projectiles pass through enemies */
export class PierceGem extends SupportGem {
  constructor() {
    super('pierce', 'Pierce', '➡️', ['projectile']);
  }

  getDescription(): string {
    const bonus = this.getBonus();
    const damagePercent = Math.round(((bonus.damageMultiplier || 1) - 1) * 100);
    return `Pierces ${bonus.pierceCount} targets, +${damagePercent}% damage`;
  }

  getBonus(): SupportGemBonus {
    // +2 pierce base (+1 per 8 levels), 0% more damage (+1% per 1 level)
    const additionalPierce = Math.floor((this.level - 1) / 8);
    const damageBonus = (this.level - 1) * 0.01;
    return {
      pierceCount: 3 + additionalPierce,
      damageMultiplier: 1 + damageBonus
    };
  }
}

/** Attack Speed Up - increases fire rate */
export class AspdUpGem extends SupportGem {
  constructor() {
    super('aspd_up', 'Attack Speed', '🔥', ['projectile', 'aoe']);
  }

  getDescription(): string {
    const bonus = this.getBonus().aspdBonus || 0;
    return `+${Math.round(bonus * 100)}% attack speed`;
  }

  getBonus(): SupportGemBonus {
    return {
      aspdBonus: 0.2 + this.level * 0.01
    };
  }
}

/** Increased Area of Effect - increases radius of AOE skills */
export class IncreasedAreaGem extends SupportGem {
  constructor() {
    super('inc_aoe', 'Increased Area of Effect', '🔴', ['aoe']);
  }

  getDescription(): string {
    const bonus = this.getBonus().radiusMultiplier || 1;
    return `+${Math.round((bonus - 1) * 100)}% area of effect`;
  }

  getBonus(): SupportGemBonus {
    // +30% increased area of effect, +1% per level
    const radiusIncrease = 0.30 + (this.level - 1) * 0.01;
    return {
      radiusMultiplier: 1 + radiusIncrease
    };
  }
}

/** Poison - converts damage to DOT, stacks transfer on enemy death */
export class PoisonGem extends SupportGem {
  constructor() {
    // Works with all attack types
    super('poison', 'Poison', '☠️', ['projectile', 'aoe']);
  }

  getDescription(): string {
    const duration = this.getDuration() / 1000;
    const totalDamage = Math.round(this.getPoisonDamageMultiplier() * 100);
    return `Deals ${totalDamage}% damage as poison over ${duration}s. Stacks transfer on kill.`;
  }

  /** Get base poison duration in ms */
  getDuration(): number {
    return 5000;
  }

  /** Get poison total damage multiplier (200% base + 5% per level) */
  getPoisonDamageMultiplier(): number {
    return 2.0 + (this.level - 1) * 0.05;
  }

  /** Adds poison and duration tags to the linked attack */
  override getAddedTags(): string[] {
    return ['poison', 'duration'];
  }

  getBonus(): SupportGemBonus {
    return {
      poisonConversion: true,
      poisonDuration: this.getDuration(),
      poisonDamageMultiplier: this.getPoisonDamageMultiplier()
    };
  }
}

/** Increased Duration - increases duration of effects */
export class IncreasedDurationGem extends SupportGem {
  constructor() {
    super('inc_duration', 'Increased Duration', '⏱️', ['duration']);
  }

  getDescription(): string {
    const bonus = this.getBonus().durationMultiplier || 1;
    return `+${Math.round((bonus - 1) * 100)}% effect duration`;
  }

  getBonus(): SupportGemBonus {
    // +30% increased duration, +2% per level
    const durationIncrease = 0.30 + (this.level - 1) * 0.01;
    return {
      durationMultiplier: 1 + durationIncrease
    };
  }
}

/** Ignite - converts damage to fire DOT, enemies explode on death spreading ignite */
export class IgniteGem extends SupportGem {
  constructor() {
    super('ignite', 'Ignite', '🔥', ['projectile', 'aoe']);
  }

  getDescription(): string {
    const duration = this.getDuration() / 1000;
    const totalDamage = Math.round(this.getIgniteDamageMultiplier() * 100);
    const explosionRadius = this.getExplosionRadius();
    return `Ignites for ${totalDamage}% damage over ${duration}s. On death: explodes (${explosionRadius} radius), spreading ignite.`;
  }

  /** Get base ignite duration in ms */
  getDuration(): number {
    return 3000; // Shorter than poison (3s vs 5s) but more impactful
  }

  /** Get ignite total damage multiplier (150% base + 5% per level) */
  getIgniteDamageMultiplier(): number {
    return 1;
  }

  /** Get explosion radius (pixels) */
  getExplosionRadius(): number {
    return 80 + (this.level - 1) * 2; // Grows with level
  }

  /** Get explosion damage as % of remaining ignite damage */
  getExplosionDamagePercent(): number {
    return 0.5 + (this.level - 1) * 0.02; // 50% base, +2% per level
  }

  override getAddedTags(): string[] {
    return ['ignite', 'duration'];
  }

  getBonus(): SupportGemBonus {
    return {
      igniteConversion: true,
      igniteDuration: this.getDuration(),
      igniteDamageMultiplier: this.getIgniteDamageMultiplier(),
      igniteExplosionRadius: this.getExplosionRadius(),
      igniteExplosionDamage: this.getExplosionDamagePercent()
    };
  }
}

/** Concentrated Effect - more area damage but less area of effect */
export class ConcentratedEffectGem extends SupportGem {
  constructor() {
    super('conc_effect', 'Concentrated Effect', '🎯', ['aoe']);
  }

  getDescription(): string {
    const bonus = this.getBonus();
    const moreDamage = Math.round(((bonus.areaDamageMultiplier || 1) - 1) * 100);
    const lessAoe = Math.round((1 - (bonus.radiusMultiplier || 1)) * 100);
    return `${moreDamage}% more Area Damage, ${lessAoe}% less Area of Effect`;
  }

  getBonus(): SupportGemBonus {
    // 25% more area damage base, +1% per level
    const areaDamageBonus = 0.25 + (this.level - 1) * 0.01;
    // 30% less area of effect (fixed)
    const aoeReduction = 0.30;
    return {
      areaDamageMultiplier: 1 + areaDamageBonus,
      radiusMultiplier: 1 - aoeReduction
    };
  }
}

/** Efficacy - more damage over time and increased duration */
export class EfficacyGem extends SupportGem {
  constructor() {
    super('efficacy', 'Efficacy', '⏳', ['duration']);
  }

  getDescription(): string {
    const bonus = this.getBonus();
    const moreDotDamage = Math.round(((bonus.dotDamageMultiplier || 1) - 1) * 100);
    const moreDuration = Math.round(((bonus.durationMultiplier || 1) - 1) * 100);
    return `${moreDotDamage}% more Damage over Time, ${moreDuration}% increased Duration`;
  }

  getBonus(): SupportGemBonus {
    // 15% more DoT damage base, +1% per 3 levels
    const dotDamageBonus = 0.15 + Math.floor((this.level - 1) / 3) * 0.01;
    // 15% increased duration base, +1% per 3 levels
    const durationBonus = 0.15 + Math.floor((this.level - 1) / 3) * 0.01;
    return {
      dotDamageMultiplier: 1 + dotDamageBonus,
      durationMultiplier: 1 + durationBonus
    };
  }
}
