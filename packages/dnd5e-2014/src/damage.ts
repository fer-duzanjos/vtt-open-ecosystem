export const DAMAGE_TYPES = [
  "acid", "bludgeoning", "cold", "fire", "force", "lightning",
  "necrotic", "piercing", "poison", "psychic", "radiant", "slashing", "thunder",
] as const;

export type DamageType = (typeof DAMAGE_TYPES)[number];

export interface DamageDefenses {
  readonly resistances?: readonly DamageType[];
  readonly vulnerabilities?: readonly DamageType[];
  readonly immunities?: readonly DamageType[];
}

export interface DamageAdjustment {
  readonly incoming: number;
  readonly afterDefenses: number;
  readonly type: DamageType;
  readonly outcome: "normal" | "resisted" | "vulnerable" | "immune" | "resistance-vulnerability-cancel";
}

export function adjustDamage(
  amount: number,
  type: DamageType,
  defenses: DamageDefenses = {},
): DamageAdjustment {
  if (!Number.isSafeInteger(amount) || amount < 0) {
    throw new RangeError("Damage amount must be a non-negative integer.");
  }
  if (!DAMAGE_TYPES.includes(type)) {
    throw new RangeError("Unknown damage type.");
  }

  const immune = defenses.immunities?.includes(type) ?? false;
  const resistant = defenses.resistances?.includes(type) ?? false;
  const vulnerable = defenses.vulnerabilities?.includes(type) ?? false;

  if (immune) return { incoming: amount, afterDefenses: 0, type, outcome: "immune" };
  if (resistant && vulnerable) {
    return { incoming: amount, afterDefenses: amount, type, outcome: "resistance-vulnerability-cancel" };
  }
  if (resistant) {
    return { incoming: amount, afterDefenses: Math.floor(amount / 2), type, outcome: "resisted" };
  }
  if (vulnerable) {
    return { incoming: amount, afterDefenses: amount * 2, type, outcome: "vulnerable" };
  }
  return { incoming: amount, afterDefenses: amount, type, outcome: "normal" };
}
