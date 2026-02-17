# Game Mechanics

A concise reference for the game mechanics in Vibe Survivor.

---

## Core Gameplay

**Genre:** Vampire Survivors-like auto-battler with Path of Exile-inspired gem system.

**Objective:** Survive waves of enemies, collect experience, and build powerful attack combinations using gems.

---

## Player

- **Movement:** WASD keys
- **Health:** 10 HP (max)
- **Speed:** 200 units/sec
- **Magnet Range:** 100 units (auto-collects nearby XP shards)
- **Invincibility Frames:** 1 second of immunity after taking damage (player blinks during this)

---

## Enemies

Currently only **Slimes** exist:
- **Health:** 2 HP
- **Speed:** 80 units/sec
- **Behavior:** Chase the player, cannot enter the camp safe zone
- **On Death:** Drop experience shards, transfer poison stacks (if poisoned), explode (if ignited)

---

## Camp (Safe Zone)

- Located at game start position
- **300x300 pixel** fenced area with exit on right side
- Enemies cannot enter or spawn inside
- Player is safe while inside

---

## Difficulty Scaling

Difficulty scales with **player distance from camp**:

| Parameter | Near Camp | Far from Camp (5000+ units) |
|-----------|-----------|------------------------------|
| Spawn Interval | 2000ms | 100ms |
| Max Enemies | 10 | 100 |
| Group Size | 1 | ~4 |

---

## Gem System

Inspired by Path of Exile. Gems modify how the player attacks.

### Gem Socket

- **1 Attack Gem slot** (required)
- **3 Support Gem slots** (optional)
- Support gems only work if they share a **tag** with the attack gem (or tags added by other equipped support gems)

### Gem Experience

- XP from enemy kills is split equally among all equipped gems
- Gems level up and gain power (typically +10% damage per level for attack gems)

---

## Attack Gems

| Gem | Icon | Type | Base Damage | Fire Rate | Tags | Description |
|-----|------|------|-------------|-----------|------|-------------|
| Arrow | 🏹 | Projectile | 1 | 500ms | projectile | Fires arrows at nearest enemy |
| Blast | 💥 | AOE | 1 | 1000ms | aoe | Explodes at nearest enemy location (50px radius) |
| Aura | 🔮 | AOE | 2 | 2000ms | aoe | Continuous damage field around player (80px radius) |

---

## Support Gems

### Projectile Supports (require `projectile` tag)

| Gem | Icon | Effect |
|-----|------|--------|
| Lesser Multiple Projectiles | 🌟 | +2 projectiles, 15% less damage |
| Greater Multiple Projectiles | 💫 | +4 projectiles, 35% less damage |
| Chain | 🔗 | Bounces to 3 additional enemies, 30% less damage |
| Fork | 🔱 | Splits into 2 projectiles on first hit, 10% less damage |
| Pierce | ➡️ | Passes through 3 enemies |

### AOE Supports (require `aoe` tag)

| Gem | Icon | Effect |
|-----|------|--------|
| Increased Area of Effect | 🔴 | +30% area radius |
| Concentrated Effect | 🎯 | +25% area damage, -30% area radius |

### Universal Supports (work with `projectile` or `aoe`)

| Gem | Icon | Effect |
|-----|------|--------|
| Attack Speed | 🚀 | +20% attack speed |
| Poison | ☠️ | Converts damage to poison DOT, adds `poison` and `duration` tags |
| Ignite | 🔥 | Converts damage to fire DOT, adds `ignite` and `duration` tags |

### Duration Supports (require `duration` tag)

| Gem | Icon | Effect |
|-----|------|--------|
| Increased Duration | ⏱️ | +30% effect duration |
| Efficacy | ⏳ | +15% DoT damage, +15% duration |

---

## Status Effects

### Poison

- **Behavior:** Stacking DOT (damage over time)
- **Base Duration:** 5 seconds
- **Damage:** 200% of hit damage dealt over duration
- **Visual:** Green tint, ☠️ icon with stack count
- **On Death:** Remaining stacks transfer to nearest enemy (prefers unpoisoned targets)

### Ignite

- **Behavior:** Non-stacking DOT (refreshes on re-application)
- **Base Duration:** 3 seconds
- **Damage:** 100% of hit damage dealt over duration
- **Visual:** Orange tint, 🔥 icon
- **On Death:** Explodes dealing 50% of remaining damage to nearby enemies, spreads ignite to them

---

## Projectile Behaviors

### Chain
- Projectile bounces to next nearest enemy after hitting
- Range limit: 250 units per bounce
- Speed increases 15% per bounce
- Cannot hit same enemy twice

### Fork
- On first hit, projectile splits into 2 at ±30° angles
- Forked projectiles inherit all properties (damage, chain, pierce, etc.)
- Fork count decreases by 1 for forked projectiles

### Pierce
- Projectile passes through enemies without stopping
- Tracks which enemies were hit to avoid double-damage
- Pierce count decreases by 1 per enemy

---

## Experience Shards

- Dropped by enemies on death
- **Value:** 10 XP each
- **Behavior:** Float and rotate, magnetically attracted to player when within magnet range
- **Collection:** Scale up and fade when collected, XP distributed to gems

---

## Tag System

Tags determine which support gems can link to an attack gem:

| Tag | Meaning |
|-----|---------|
| `projectile` | Fires physical projectiles |
| `aoe` | Deals area-of-effect damage |
| `poison` | Added by Poison gem, enables duration supports |
| `ignite` | Added by Ignite gem, enables duration supports |
| `duration` | Has duration-based effects |

Support gems can **add tags** to the attack (e.g., Poison adds `poison` and `duration`), enabling other supports to link.

---

## Combat Flow

1. Weapon auto-fires based on attack gem type and fire rate
2. For projectiles: targets nearest enemy within range
3. For AOE: Blast targets nearest enemy, Aura damages around player
4. Damage/status applied based on support gems
5. Enemy death triggers: XP drop, poison transfer, ignite explosion
6. Player collects XP, gems level up
