export interface RageProgression {
  readonly usesPerLongRest: number | "unlimited";
  readonly damageBonus: number;
  readonly durationSeconds: 60;
  readonly activationAction: "bonus-action";
  readonly endsWhenUnconscious: true;
  readonly requiresNoHeavyArmor: true;
}

export function getRageProgression(barbarianLevel: number): RageProgression {
  if (!Number.isSafeInteger(barbarianLevel) || barbarianLevel < 1 || barbarianLevel > 20) {
    throw new RangeError("Barbarian level must be an integer between 1 and 20.");
  }
  const usesPerLongRest = barbarianLevel === 20
    ? "unlimited"
    : barbarianLevel >= 17 ? 6
    : barbarianLevel >= 12 ? 5
    : barbarianLevel >= 6 ? 4
    : barbarianLevel >= 3 ? 3
    : 2;
  const damageBonus = barbarianLevel >= 16 ? 4 : barbarianLevel >= 9 ? 3 : 2;
  return {
    usesPerLongRest,
    damageBonus,
    durationSeconds: 60,
    activationAction: "bonus-action",
    endsWhenUnconscious: true,
    requiresNoHeavyArmor: true,
  };
}

export function canEnterRage(input: {
  readonly barbarianLevel: number;
  readonly wearingHeavyArmor: boolean;
  readonly remainingUses: number;
}): boolean {
  const progression = getRageProgression(input.barbarianLevel);
  if (!Number.isSafeInteger(input.remainingUses) || input.remainingUses < 0) {
    throw new RangeError("Remaining Rage uses must be a non-negative integer.");
  }
  return !input.wearingHeavyArmor &&
    (progression.usesPerLongRest === "unlimited" || input.remainingUses > 0);
}

export interface RageTurnActivity {
  readonly unconscious: boolean;
  readonly attackedHostileCreatureSincePreviousTurn: boolean;
  readonly tookDamageSincePreviousTurn: boolean;
}

export function shouldEndRageAtTurnEnd(activity: RageTurnActivity): boolean {
  if (activity.unconscious) return true;
  return !activity.attackedHostileCreatureSincePreviousTurn &&
    !activity.tookDamageSincePreviousTurn;
}

export function getRageDamageBonus(input: {
  readonly barbarianLevel: number;
  readonly meleeWeaponAttack: boolean;
  readonly usedStrength: boolean;
}): number {
  const progression = getRageProgression(input.barbarianLevel);
  return input.meleeWeaponAttack && input.usedStrength ? progression.damageBonus : 0;
}

export function getRageBenefits(): {
  readonly strengthCheckAndSaveAdvantage: true;
  readonly resistance: readonly ["bludgeoning", "piercing", "slashing"];
  readonly canCastSpells: false;
  readonly canConcentrateOnSpells: false;
} {
  return {
    strengthCheckAndSaveAdvantage: true,
    resistance: ["bludgeoning", "piercing", "slashing"],
    canCastSpells: false,
    canConcentrateOnSpells: false,
  };
}

import type { DamageType } from "./damage.js";
import type { RollMode } from "./checks.js";
import type { AbilityName } from "./ability-scores.js";

/** Adds Rage's physical damage resistances to the character's existing defenses. */
export function getRageDamageDefenses(
  isRaging: boolean,
  existing: readonly DamageType[] = [],
): readonly DamageType[] {
  return isRaging
    ? [...new Set<DamageType>([...existing, "bludgeoning", "piercing", "slashing"])]
    : [...new Set(existing)];
}

/** Resolves advantage/disadvantage for Strength checks and Strength saving throws while raging. */
export function getRageStrengthRollMode(input: {
  readonly isRaging: boolean;
  readonly ability: AbilityName;
  readonly existingMode?: RollMode;
}): RollMode {
  const existingMode = input.existingMode ?? "normal";
  if (!input.isRaging || input.ability !== "strength") return existingMode;
  if (existingMode === "disadvantage") return "normal";
  return "advantage";
}
