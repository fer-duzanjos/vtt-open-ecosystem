import { rollD20Check } from "./checks.js";
import type { D20CheckOptions, D20CheckResult } from "./checks.js";

export interface AttackRollResult extends D20CheckResult {
  readonly targetArmorClass: number;
  readonly hit: boolean;
  readonly criticalHit: boolean;
  readonly criticalMiss: boolean;
}

export function rollAttackRoll(
  attackModifier: number,
  targetArmorClass: number,
  options: D20CheckOptions = {},
): AttackRollResult {
  if (!Number.isSafeInteger(targetArmorClass) || targetArmorClass < 0) {
    throw new RangeError("Target Armor Class must be a non-negative integer.");
  }

  const result = rollD20Check(attackModifier, options);
  const criticalHit = result.selectedRoll === 20;
  const criticalMiss = result.selectedRoll === 1;
  const hit = !criticalMiss && (criticalHit || result.total >= targetArmorClass);

  return {
    ...result,
    targetArmorClass,
    hit,
    criticalHit,
    criticalMiss,
  };
}
