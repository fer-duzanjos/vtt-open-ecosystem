export type SpellSlotProgression = "full" | "half" | "half-rounded-up" | "third";

export interface MulticlassSpellcastingContribution {
  readonly className: string;
  readonly classLevel: number;
  readonly progression: SpellSlotProgression | "none";
  /** True only when the character has the subclass feature granting third-caster progression. */
  readonly hasThirdCasterFeature?: boolean;
}

export interface MulticlassSpellSlotProgression {
  readonly effectiveCasterLevel: number;
  readonly slotsByLevel: readonly number[];
  readonly totalSlots: number;
}

/** D&D 5e (2014) multiclass Spellcasting table, levels 1–20. */
const SPELL_SLOT_TABLE: readonly (readonly number[])[] = [
  [2], [3], [4, 2], [4, 3], [4, 3, 2],
  [4, 3, 3], [4, 3, 3, 1], [4, 3, 3, 2], [4, 3, 3, 3, 1], [4, 3, 3, 3, 2],
  [4, 3, 3, 3, 2, 1], [4, 3, 3, 3, 2, 1], [4, 3, 3, 3, 2, 1, 1],
  [4, 3, 3, 3, 2, 1, 1], [4, 3, 3, 3, 2, 1, 1, 1],
  [4, 3, 3, 3, 2, 1, 1, 1, 1], [4, 3, 3, 3, 2, 1, 1, 1, 1, 1],
  [4, 3, 3, 3, 3, 1, 1, 1, 1, 1],
  [4, 3, 3, 3, 3, 2, 1, 1, 1, 1],
  [4, 3, 3, 3, 3, 2, 2, 1, 1, 1],
];

export function getMulticlassSpellSlotProgression(
  contributions: readonly MulticlassSpellcastingContribution[],
): MulticlassSpellSlotProgression {
  if (contributions.length === 0) throw new RangeError("At least one class contribution is required.");
  const seen = new Set<string>();
  let effectiveCasterLevel = 0;
  for (const item of contributions) {
    if (!item.className.trim() || seen.has(item.className)) throw new RangeError("Class contribution names must be non-empty and unique.");
    seen.add(item.className);
    if (!Number.isSafeInteger(item.classLevel) || item.classLevel < 1 || item.classLevel > 20) {
      throw new RangeError("Class level must be an integer between 1 and 20.");
    }
    switch (item.progression) {
      case "full": effectiveCasterLevel += item.classLevel; break;
      case "half": effectiveCasterLevel += Math.floor(item.classLevel / 2); break;
      case "half-rounded-up": effectiveCasterLevel += Math.ceil(item.classLevel / 2); break;
      case "third":
        if (item.hasThirdCasterFeature) effectiveCasterLevel += Math.floor(item.classLevel / 3);
        break;
      case "none": break;
      default: throw new RangeError("Unsupported spellcasting progression.");
    }
  }
  if (effectiveCasterLevel > 20) throw new RangeError("Effective multiclass caster level cannot exceed 20.");
  const slots = effectiveCasterLevel === 0
    ? []
    : [...SPELL_SLOT_TABLE[effectiveCasterLevel - 1]];
  return {
    effectiveCasterLevel,
    slotsByLevel: slots,
    totalSlots: slots.reduce((sum, count) => sum + count, 0),
  };
}
