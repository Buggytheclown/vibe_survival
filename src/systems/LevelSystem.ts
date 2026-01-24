import Phaser from 'phaser';
import { Player } from '../entities/Player';
import { Weapon } from '../entities/Projectile';

export interface Upgrade {
  id: string;
  name: string;
  icon: string;
  apply: (player: Player, weapon: Weapon) => void;
}

export class LevelSystem {
  scene: Phaser.Scene;
  level: number;
  experience: number;
  expToNextLevel: number;
  expScaling: number;
  upgrades: Upgrade[];

  constructor(scene: Phaser.Scene) {
    this.scene = scene;
    this.level = 1;
    this.experience = 0;
    this.expToNextLevel = 50;
    this.expScaling = 1.1;

    // All possible upgrades
    this.upgrades = [
      // {
      //   id: 'hp_up',
      //   name: '+2 Max HP',
      //   icon: '❤️',
      //   apply: (player: Player, _weapon: Weapon) => {
      //     player.maxHealth += 2;
      //     player.health += 2;
      //     player.updateHealthBar();
      //   }
      // },
      // {
      //   id: 'heal',
      //   name: 'Heal 3 HP',
      //   icon: '💚',
      //   apply: (player: Player, _weapon: Weapon) => {
      //     player.health = Math.min(player.health + 3, player.maxHealth);
      //     player.updateHealthBar();
      //   }
      // },
      // {
      //   id: 'speed_up',
      //   name: '+15% Move Speed',
      //   icon: '👟',
      //   apply: (player: Player, _weapon: Weapon) => {
      //     player.speed *= 1.15;
      //   }
      // },
      // {
      //   id: 'damage_up',
      //   name: '+1 Damage',
      //   icon: '⚔️',
      //   apply: (_player: Player, weapon: Weapon) => {
      //     weapon.damage += 1;
      //   }
      // },
      {
        id: 'fire_rate',
        name: '+20% Fire Rate',
        icon: '🔥',
        apply: (_player: Player, weapon: Weapon) => {
          weapon.addAspdBonus(0.2);
        }
      },
      {
        id: 'projectiles',
        name: '+1 Projectile',
        icon: '🌟',
        apply: (_player: Player, weapon: Weapon) => {
          weapon.projectileCount += 1;
        }
      },
      // {
      //   id: 'range_up',
      //   name: '+25% Range',
      //   icon: '🎯',
      //   apply: (_player: Player, weapon: Weapon) => {
      //     weapon.range *= 1.25;
      //   }
      // },
      {
        id: 'magnet',
        name: '+50% Pickup Range',
        icon: '🧲',
        apply: (player: Player, _weapon: Weapon) => {
          player.magnetRange *= 1.5;
        }
      },
      {
        id: 'bounce',
        name: '+1 Bounce',
        icon: '🔄',
        apply: (_player: Player, weapon: Weapon) => {
          weapon.bounceCount += 1;
        }
      },
    ];
  }

  addExperience(amount: number): boolean {
    this.experience += amount;

    if (this.experience >= this.expToNextLevel) {
      this.experience -= this.expToNextLevel;
      this.levelUp();
      return true;
    }
    return false;
  }

  levelUp(): void {
    this.level++;
    this.expToNextLevel = Math.floor(this.expToNextLevel * this.expScaling);
  }

  getRandomUpgrades(count: number = 3): Upgrade[] {
    const shuffled = [...this.upgrades].sort(() => Math.random() - 0.5);
    return shuffled.slice(0, count);
  }

  getExpProgress(): number {
    return this.experience / this.expToNextLevel;
  }
}
