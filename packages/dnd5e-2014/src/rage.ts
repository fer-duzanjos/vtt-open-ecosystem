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
