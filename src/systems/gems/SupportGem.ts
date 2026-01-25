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
}

export abstract class SupportGem extends BaseGem {
  constructor(id: string, name: string, icon: string, tags: string[] = []) {
    super(id, name, icon, 'support', tags);
  }

  /** Get the bonus this support gem provides at current level */
  abstract getBonus(): SupportGemBonus;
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
    // +2 chains always, 30% less damage (+1% per 1 level)
    const damageReduction = 0.30 - (this.level - 1) * 0.01;
    return {
      bounceCount: 2,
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
    // Forks into 2 projectiles on first hit, 10% less damage (+1% per 1 level)
    const damageReduction = 0.10 - (this.level - 1) * 0.01;
    return {
      forkCount: 1,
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
      pierceCount: 2 + additionalPierce,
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
