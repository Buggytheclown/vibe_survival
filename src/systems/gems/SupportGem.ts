import { BaseGem } from './Gem';

export interface SupportGemBonus {
  projectileCount?: number;
  bounceCount?: number;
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

/** Split Shot - adds additional projectiles */
export class SplitShotGem extends SupportGem {
  constructor() {
    super('split_shot', 'Split Shot', '🌟');
  }

  getDescription(): string {
    return `+${this.getBonus().projectileCount} projectile(s) per shot`;
  }

  getBonus(): SupportGemBonus {
    // +1 projectile per level
    return {
      projectileCount: this.level
    };
  }
}

/** Bouncing Shots - projectiles bounce to additional enemies */
export class BouncingShotsGem extends SupportGem {
  constructor() {
    super('bouncing_shots', 'Bouncing Shots', '🔄');
  }

  getDescription(): string {
    return `Projectiles bounce to ${this.getBonus().bounceCount} additional target(s)`;
  }

  getBonus(): SupportGemBonus {
    // +1 bounce per level
    return {
      bounceCount: this.level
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
