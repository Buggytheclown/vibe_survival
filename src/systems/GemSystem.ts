import Phaser from 'phaser';
import { BaseGem } from './gems/Gem';
import { AttackGem, ArrowAttackGem, BlastAttackGem, AuraAttackGem, ProjectileAttackGem, AoeAttackGem } from './gems/AttackGem';
import { SupportGem, LesserMultipleProjectilesGem, GreaterMultipleProjectilesGem, ChainGem, ForkGem, PierceGem, AspdUpGem, IncreasedAreaGem, PoisonGem, IncreasedDurationGem, IgniteGem, ConcentratedEffectGem, EfficacyGem } from './gems/SupportGem';

export interface ComputedGemStats {
  damage: number;
  fireRate: number;
  range: number;
  radius: number;
  projectileSpeed: number;
  projectileCount: number;
  bounceCount: number;
  forkCount: number;
  pierceCount: number;
  // Poison stats
  poisonEnabled: boolean;
  poisonDuration: number;           // Final duration (after duration multipliers)
  poisonBaseDuration: number;       // Base duration (before duration multipliers)
  poisonDamageMultiplier: number;   // Total damage = hit damage * this multiplier
  // Ignite stats
  igniteEnabled: boolean;
  igniteDuration: number;           // Final duration (after duration multipliers)
  igniteBaseDuration: number;       // Base duration (before duration multipliers)
  igniteDamageMultiplier: number;   // Total damage = hit damage * this multiplier
  igniteExplosionRadius: number;    // Explosion radius on death
  igniteExplosionDamage: number;    // Explosion damage as % of remaining ignite damage
  // Area damage multiplier (Concentrated Effect)
  areaDamageMultiplier: number;     // Multiplier for area damage
  // DoT damage multiplier (Efficacy)
  dotDamageMultiplier: number;      // Multiplier for damage over time
}

export class GemSocket {
  attackGem: AttackGem | null = null;
  supportGems: (SupportGem | null)[] = [null, null, null];

  getEquippedGems(): BaseGem[] {
    const gems: BaseGem[] = [];
    if (this.attackGem) gems.push(this.attackGem);
    this.supportGems.forEach(gem => {
      if (gem) gems.push(gem);
    });
    return gems;
  }

  getEquippedCount(): number {
    return this.getEquippedGems().length;
  }
}

export class GemSystem {
  private scene: Phaser.Scene;
  private socket: GemSocket;
  
  // All available gems (unlocked)
  private availableAttackGems: AttackGem[] = [];
  private availableSupportGems: SupportGem[] = [];

  // Event emitter for gem changes
  private onGemChangeCallbacks: (() => void)[] = [];

  constructor(scene: Phaser.Scene) {
    this.scene = scene;
    this.socket = new GemSocket();

    // Initialize all available gems
    this.initializeGems();

    // Equip default attack gem
    this.equipAttackGem(this.availableAttackGems[0]);
  }

  private initializeGems(): void {
    // Attack gems
    this.availableAttackGems = [
      new ArrowAttackGem(),
      new BlastAttackGem(),
      new AuraAttackGem()
    ];

    // Support gems
    this.availableSupportGems = [
      new LesserMultipleProjectilesGem(),
      new GreaterMultipleProjectilesGem(),
      new ChainGem(),
      new ForkGem(),
      new PierceGem(),
      new AspdUpGem(),
      new IncreasedAreaGem(),
      new ConcentratedEffectGem(),
      new PoisonGem(),
      new IgniteGem(),
      new IncreasedDurationGem(),
      new EfficacyGem()
    ];

    // Create textures for all attack gems
    this.availableAttackGems.forEach(gem => {
      gem.createTexture(this.scene);
    });
  }

  // Gem equipment methods
  equipAttackGem(gem: AttackGem): void {
    this.socket.attackGem = gem;
    gem.createTexture(this.scene);
    
    // Unequip support gems that are incompatible with the new attack gem
    for (let i = 0; i < this.socket.supportGems.length; i++) {
      const supportGem = this.socket.supportGems[i];
      if (supportGem && !this.canLinkGems(gem, supportGem)) {
        this.socket.supportGems[i] = null;
      }
    }
    
    this.notifyGemChange();
  }

  equipSupportGem(gem: SupportGem, slotIndex: number): void {
    if (slotIndex < 0 || slotIndex >= 3) return;
    
    // Check if support gem is compatible with current attack gem
    if (!this.canLinkGems(this.socket.attackGem, gem)) {
      return;
    }
    
    // Remove gem from any other slot first
    for (let i = 0; i < this.socket.supportGems.length; i++) {
      if (this.socket.supportGems[i]?.id === gem.id) {
        this.socket.supportGems[i] = null;
      }
    }
    
    this.socket.supportGems[slotIndex] = gem;
    this.notifyGemChange();
  }

  unequipSupportGem(slotIndex: number): void {
    if (slotIndex < 0 || slotIndex >= 3) return;
    this.socket.supportGems[slotIndex] = null;
    this.notifyGemChange();
  }

  // XP distribution
  distributeExperience(totalExp: number): void {
    const equippedGems = this.socket.getEquippedGems();
    if (equippedGems.length === 0) return;

    const expPerGem = Math.floor(totalExp / equippedGems.length);
    const remainder = totalExp % equippedGems.length;

    equippedGems.forEach((gem, index) => {
      // Give remainder XP to first gems
      const bonus = index < remainder ? 1 : 0;
      gem.addExperience(expPerGem + bonus);
    });

    this.notifyGemChange();
  }

  // Compute final stats from attack gem + support gems
  getComputedStats(): ComputedGemStats {
    const attackGem = this.socket.attackGem;
    
    if (!attackGem) {
      return {
        damage: 1,
        fireRate: 1000,
        range: 300,
        radius: 0,
        projectileSpeed: 400,
        projectileCount: 1,
        bounceCount: 0,
        forkCount: 0,
        pierceCount: 0,
        poisonEnabled: false,
        poisonDuration: 0,
        poisonBaseDuration: 0,
        poisonDamageMultiplier: 1,
        igniteEnabled: false,
        igniteDuration: 0,
        igniteBaseDuration: 0,
        igniteDamageMultiplier: 1,
        igniteExplosionRadius: 0,
        igniteExplosionDamage: 0,
        areaDamageMultiplier: 1,
        dotDamageMultiplier: 1
      };
    }

    // Start with attack gem base stats
    let damage = attackGem.getDamage();
    let fireRate = attackGem.getFireRate();
    let range = attackGem.getRange();
    let radius = attackGem instanceof AoeAttackGem 
      ? attackGem.getRadius() 
      : 0;
    const projectileSpeed = attackGem instanceof ProjectileAttackGem 
      ? attackGem.getProjectileSpeed() 
      : 0;
    let projectileCount = 1;
    let bounceCount = 0;
    let forkCount = 0;
    let pierceCount = 0;
    let totalAspdBonus = 0;
    let poisonEnabled = false;
    let poisonBaseDuration = 0;
    let poisonDamageMultiplier = 1;
    let igniteEnabled = false;
    let igniteBaseDuration = 0;
    let igniteDamageMultiplier = 1;
    let igniteExplosionRadius = 0;
    let igniteExplosionDamage = 0;
    let durationMultiplier = 1;
    let areaDamageMultiplier = 1;
    let dotDamageMultiplier = 1;

    // Apply support gem bonuses
    this.socket.supportGems.forEach(supportGem => {
      if (!supportGem) return;

      const bonus = supportGem.getBonus();
      
      if (bonus.projectileCount) {
        projectileCount += bonus.projectileCount;
      }
      if (bonus.bounceCount) {
        bounceCount += bonus.bounceCount;
      }
      if (bonus.forkCount) {
        forkCount += bonus.forkCount;
      }
      if (bonus.pierceCount) {
        pierceCount += bonus.pierceCount;
      }
      if (bonus.aspdBonus) {
        totalAspdBonus += bonus.aspdBonus;
      }
      if (bonus.damageMultiplier) {
        damage = Math.max(1, Math.floor(damage * bonus.damageMultiplier));
      }
      if (bonus.rangeMultiplier) {
        range = Math.floor(range * bonus.rangeMultiplier);
      }
      if (bonus.radiusMultiplier) {
        radius = Math.floor(radius * bonus.radiusMultiplier);
      }
      if (bonus.poisonConversion) {
        poisonEnabled = true;
        poisonBaseDuration = bonus.poisonDuration || 0;
        poisonDamageMultiplier = bonus.poisonDamageMultiplier || 1;
      }
      if (bonus.igniteConversion) {
        igniteEnabled = true;
        igniteBaseDuration = bonus.igniteDuration || 0;
        igniteDamageMultiplier = bonus.igniteDamageMultiplier || 1;
        igniteExplosionRadius = bonus.igniteExplosionRadius || 80;
        igniteExplosionDamage = bonus.igniteExplosionDamage || 0.5;
      }
      if (bonus.durationMultiplier) {
        durationMultiplier *= bonus.durationMultiplier;
      }
      if (bonus.areaDamageMultiplier) {
        areaDamageMultiplier *= bonus.areaDamageMultiplier;
      }
      if (bonus.dotDamageMultiplier) {
        dotDamageMultiplier *= bonus.dotDamageMultiplier;
      }
    });

    // Apply attack speed bonus
    if (totalAspdBonus > 0) {
      fireRate = Math.max(100, fireRate / (1 + totalAspdBonus));
    }

    // Apply duration multiplier to poison duration (but keep base for DPS calculation)
    const poisonDuration = poisonEnabled 
      ? Math.floor(poisonBaseDuration * durationMultiplier) 
      : 0;

    // Apply duration multiplier to ignite duration (but keep base for DPS calculation)
    const igniteDuration = igniteEnabled 
      ? Math.floor(igniteBaseDuration * durationMultiplier) 
      : 0;

    return {
      damage,
      fireRate,
      range,
      radius,
      projectileSpeed,
      projectileCount,
      bounceCount,
      forkCount,
      pierceCount,
      poisonEnabled,
      poisonDuration,
      poisonBaseDuration,
      poisonDamageMultiplier,
      igniteEnabled,
      igniteDuration,
      igniteBaseDuration,
      igniteDamageMultiplier,
      igniteExplosionRadius,
      igniteExplosionDamage,
      areaDamageMultiplier,
      dotDamageMultiplier
    };
  }

  // Getters
  getSocket(): GemSocket {
    return this.socket;
  }

  getAttackGem(): AttackGem | null {
    return this.socket.attackGem;
  }

  getAvailableAttackGems(): AttackGem[] {
    return this.availableAttackGems;
  }

  getAvailableSupportGems(): SupportGem[] {
    return this.availableSupportGems;
  }

  // Get unequipped support gems
  getUnequippedSupportGems(): SupportGem[] {
    const equippedIds = new Set(
      this.socket.supportGems.filter(g => g !== null).map(g => g!.id)
    );
    return this.availableSupportGems.filter(gem => !equippedIds.has(gem.id));
  }

  /** Get all effective tags (attack gem tags + added tags from equipped support gems) */
  getEffectiveTags(): string[] {
    const attackGem = this.socket.attackGem;
    if (!attackGem) return [];

    const tags = new Set(attackGem.tags);
    
    // Add tags from equipped support gems
    this.socket.supportGems.forEach(supportGem => {
      if (supportGem) {
        supportGem.getAddedTags().forEach(tag => tags.add(tag));
      }
    });

    return Array.from(tags);
  }

  // Check if an attack gem and support gem can be linked (share at least one tag)
  // Also considers tags added by already-equipped support gems
  canLinkGems(attackGem: AttackGem | null, supportGem: SupportGem): boolean {
    if (!attackGem) return false;
    
    // Get effective tags (attack gem + added tags from equipped support gems)
    const effectiveTags = this.getEffectiveTags();
    
    // Check if support gem shares any tag with effective tags
    return supportGem.tags.some(tag => effectiveTags.includes(tag));
  }

  // Get support gems compatible with the current attack gem
  getCompatibleSupportGems(attackGem: AttackGem | null = this.socket.attackGem): SupportGem[] {
    if (!attackGem) return [];
    return this.availableSupportGems.filter(gem => this.canLinkGems(attackGem, gem));
  }

  // Get unequipped support gems that are compatible with current attack gem
  getUnequippedCompatibleSupportGems(): SupportGem[] {
    const equippedIds = new Set(
      this.socket.supportGems.filter(g => g !== null).map(g => g!.id)
    );
    return this.getCompatibleSupportGems().filter(gem => !equippedIds.has(gem.id));
  }

  // Event handling
  onGemChange(callback: () => void): void {
    this.onGemChangeCallbacks.push(callback);
  }

  private notifyGemChange(): void {
    this.onGemChangeCallbacks.forEach(cb => cb());
  }
}
