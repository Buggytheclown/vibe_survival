export class LevelSystem {
  constructor(scene) {
    this.scene = scene;
    this.level = 1;
    this.experience = 0;
    this.expToNextLevel = 100;
    this.expScaling = 1.5; // Each level needs 50% more XP

    // All possible upgrades
    this.upgrades = [
      {
        id: 'hp_up',
        name: '+2 Max HP',
        icon: '❤️',
        apply: (player, weapon) => {
          player.maxHealth += 2;
          player.health += 2;
          player.updateHealthBar();
        }
      },
      {
        id: 'heal',
        name: 'Heal 3 HP',
        icon: '💚',
        apply: (player, weapon) => {
          player.health = Math.min(player.health + 3, player.maxHealth);
          player.updateHealthBar();
        }
      },
      {
        id: 'speed_up',
        name: '+15% Move Speed',
        icon: '👟',
        apply: (player, weapon) => {
          player.speed *= 1.15;
        }
      },
      {
        id: 'damage_up',
        name: '+1 Damage',
        icon: '⚔️',
        apply: (player, weapon) => {
          weapon.damage += 1;
        }
      },
      {
        id: 'fire_rate',
        name: '+20% Fire Rate',
        icon: '🔥',
        apply: (player, weapon) => {
          weapon.setFireRate(weapon.fireRate * 0.8);
        }
      },
      {
        id: 'projectiles',
        name: '+1 Projectile',
        icon: '🌟',
        apply: (player, weapon) => {
          weapon.projectileCount += 1;
        }
      },
      {
        id: 'range_up',
        name: '+25% Range',
        icon: '🎯',
        apply: (player, weapon) => {
          weapon.range *= 1.25;
        }
      },
      {
        id: 'magnet',
        name: '+50% Pickup Range',
        icon: '🧲',
        apply: (player, weapon) => {
          player.magnetRange *= 1.5;
        }
      },
    ];
  }

  addExperience(amount) {
    this.experience += amount;

    if (this.experience >= this.expToNextLevel) {
      this.experience -= this.expToNextLevel;
      this.levelUp();
      return true; // Level up occurred
    }
    return false;
  }

  levelUp() {
    this.level++;
    this.expToNextLevel = Math.floor(this.expToNextLevel * this.expScaling);
  }

  getRandomUpgrades(count = 3) {
    const shuffled = [...this.upgrades].sort(() => Math.random() - 0.5);
    return shuffled.slice(0, count);
  }

  getExpProgress() {
    return this.experience / this.expToNextLevel;
  }
}
