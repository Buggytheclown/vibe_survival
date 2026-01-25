import { BaseGem } from './Gem';

export interface SupportGemBonus {
  projectileCount?: number;
  bounceCount?: number;
  forkCount?: number;
  pierceCount?: number;
  aspdBonus?: number;
  damageMultiplier?: number;
  rangeMultiplier?: number;
}

export abstract class SupportGem extends BaseGem {
  constructor(id: string, name: string, icon: string) {
    super(id, name, icon, 'support');
  }

  /** Get the bonus this support gem provides at current level */
  abstract getBonus(): SupportGemBonus;
}

/** Lesser Multiple Projectiles - adds additional projectiles */
export class LesserMultipleProjectilesGem extends SupportGem {
  constructor() {
    super('lmp', 'Lesser Multiple Projectiles', '🌟');
  }

  getDescription(): string {
    const bonus = this.getBonus().projectileCount || 0;
    return `+${bonus} projectiles`;
  }

  getBonus(): SupportGemBonus {
    // +2 projectiles base, +1 per additional level
    return {
      projectileCount: 1 + this.level
    };
  }
}

/** Greater Multiple Projectiles - adds more projectiles than LMP */
export class GreaterMultipleProjectilesGem extends SupportGem {
  constructor() {
    super('gmp', 'Greater Multiple Projectiles', '💫');
  }

  getDescription(): string {
    const bonus = this.getBonus().projectileCount || 0;
    return `+${bonus} projectiles`;
  }

  getBonus(): SupportGemBonus {
    // +4 projectiles base, +2 per additional level
    return {
      projectileCount: 2 + (this.level * 2)
    };
  }
}

/** Chain - projectiles chain to additional enemies */
export class ChainGem extends SupportGem {
  constructor() {
    super('chain', 'Chain', '🔗');
  }

  getDescription(): string {
    const bonus = this.getBonus().bounceCount || 0;
    return `Chains to ${bonus} enemies`;
  }

  getBonus(): SupportGemBonus {
    // +1 chain per level
    return {
      bounceCount: this.level
    };
  }
}

/** Fork - projectiles split into 2 on hit */
export class ForkGem extends SupportGem {
  constructor() {
    super('fork', 'Fork', '🔱');
  }

  getDescription(): string {
    const bonus = this.getBonus().forkCount || 0;
    return `Forks ${bonus} time${bonus > 1 ? 's' : ''}`;
  }

  getBonus(): SupportGemBonus {
    // +1 fork per level
    return {
      forkCount: this.level
    };
  }
}

/** Pierce - projectiles pass through enemies */
export class PierceGem extends SupportGem {
  constructor() {
    super('pierce', 'Pierce', '➡️');
  }

  getDescription(): string {
    const bonus = this.getBonus().pierceCount || 0;
    return `Pierces ${bonus} enem${bonus > 1 ? 'ies' : 'y'}`;
  }

  getBonus(): SupportGemBonus {
    // +1 pierce per level
    return {
      pierceCount: this.level
    };
  }
}

/** Attack Speed Up - increases fire rate */
export class AspdUpGem extends SupportGem {
  constructor() {
    super('aspd_up', 'Attack Speed', '🔥');
  }

  getDescription(): string {
    const bonus = this.getBonus().aspdBonus || 0;
    return `+${Math.round(bonus * 100)}% attack speed`;
  }

  getBonus(): SupportGemBonus {
    // +20% attack speed per level
    return {
      aspdBonus: this.level * 0.2
    };
  }
}
