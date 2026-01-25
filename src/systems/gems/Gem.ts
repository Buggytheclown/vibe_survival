export type GemType = 'attack' | 'support';

export interface GemStats {
  damage: number;
  fireRate: number;
  range: number;
  projectileCount: number;
  bounceCount: number;
  aspdBonus: number;
}

export abstract class BaseGem {
  readonly id: string;
  readonly name: string;
  readonly icon: string;
  readonly type: GemType;
  
  level: number;
  experience: number;
  expToNextLevel: number;
  private readonly expScaling: number = 1.15;

  constructor(id: string, name: string, icon: string, type: GemType) {
    this.id = id;
    this.name = name;
    this.icon = icon;
    this.type = type;
    this.level = 1;
    this.experience = 0;
    this.expToNextLevel = 30;
  }

  addExperience(amount: number): boolean {
    this.experience += amount;
    let leveledUp = false;

    while (this.experience >= this.expToNextLevel) {
      this.experience -= this.expToNextLevel;
      this.level++;
      this.expToNextLevel = Math.floor(this.expToNextLevel * this.expScaling);
      leveledUp = true;
    }

    return leveledUp;
  }

  getExpProgress(): number {
    return this.experience / this.expToNextLevel;
  }

  abstract getDescription(): string;
}
