/** Status effect color themes for visual effects */
export const StatusColors = {
  ignite: { fill: 0x331100, stroke: 0xff6600 },
  poison: { fill: 0x113311, stroke: 0x33ff33 },
  default: { fill: 0x220033, stroke: 0x9966ff },
  // Brown variant for blast without status
  blast: { fill: 0x331100, stroke: 0x663300 }
} as const;

/** Get colors based on status effect state */
export function getStatusColors(status: { poisonEnabled: boolean; igniteEnabled: boolean }): { fill: number; stroke: number } {
  if (status.igniteEnabled) return StatusColors.ignite;
  if (status.poisonEnabled) return StatusColors.poison;
  return StatusColors.default;
}

/**
 * Calculate damage per second for DOT effects (poison/ignite)
 * @param baseDamage - The hit damage before multipliers
 * @param damageMultiplier - Multiplier for this DOT type (e.g., poisonDamageMultiplier)
 * @param baseDurationMs - Base duration in milliseconds (before Increased Duration)
 * @param dotMultiplier - Efficacy multiplier for all DOT damage
 * @returns Damage per second
 */
export function calculateDotDps(
  baseDamage: number,
  damageMultiplier: number,
  baseDurationMs: number,
  dotMultiplier: number = 1
): number {
  const totalDamage = baseDamage * damageMultiplier;
  const baseDurationSec = baseDurationMs / 1000;
  return (totalDamage / baseDurationSec) * dotMultiplier;
}
