export type AbilityScore = "strength" | "dexterity" | "constitution" | "intelligence" | "wisdom" | "charisma";

export interface Dnd5e2024BackgroundDefinition {
  readonly id: string;
  readonly abilityScores: readonly [AbilityScore, AbilityScore, AbilityScore];
  readonly originFeat: string;
  readonly skillProficiencies: readonly [string, string];
  readonly toolProficiency: string;
}

/** SRD 5.2.1 background choices; descriptive metadata, not feat/tool mechanics. */
export const DND5E_2024_BACKGROUNDS: readonly Dnd5e2024BackgroundDefinition[] = [
  {
    id: "background-acolyte",
    abilityScores: ["intelligence", "wisdom", "charisma"],
    originFeat: "Magic Initiate (Cleric)",
    skillProficiencies: ["insight", "religion"],
    toolProficiency: "calligrapher's supplies",
  },
  {
    id: "background-criminal",
    abilityScores: ["dexterity", "constitution", "intelligence"],
    originFeat: "Alert",
    skillProficiencies: ["sleight-of-hand", "stealth"],
    toolProficiency: "thieves' tools",
  },
  {
    id: "background-sage",
    abilityScores: ["constitution", "intelligence", "wisdom"],
    originFeat: "Magic Initiate (Wizard)",
    skillProficiencies: ["arcana", "history"],
    toolProficiency: "calligrapher's supplies",
  },
  {
    id: "background-soldier",
    abilityScores: ["strength", "dexterity", "constitution"],
    originFeat: "Savage Attacker",
    skillProficiencies: ["athletics", "intimidation"],
    toolProficiency: "gaming set (choice)",
  },
] as const;

export type Dnd5e2024AbilityScores = Readonly<Record<AbilityScore, number>>;
export type Dnd5e2024AbilityIncreases = Readonly<Partial<Record<AbilityScore, number>>>;

export interface BackgroundSelectionValidation {
  readonly valid: boolean;
  readonly issues: readonly string[];
  readonly grantedOriginFeat?: string;
}

/**
 * Validates the 2024 background ability-score increase pattern.
 * The caller supplies scores before background increases; no scores are mutated.
 */
export function validateDnd5e2024BackgroundSelection(input: {
  readonly backgroundId: string;
  readonly baseAbilityScores: Dnd5e2024AbilityScores;
  readonly increases: Dnd5e2024AbilityIncreases;
}): BackgroundSelectionValidation {
  const issues: string[] = [];
  const background = DND5E_2024_BACKGROUNDS.find((item) => item.id === input.backgroundId);
  if (!background) {
    return { valid: false, issues: ["The selected background has no SRD 5.2.1 definition."] };
  }

  const increaseEntries = Object.entries(input.increases) as [AbilityScore, number][];
  const eligible = new Set<AbilityScore>(background.abilityScores);
  if (increaseEntries.some(([ability, amount]) => !eligible.has(ability) || !Number.isInteger(amount) || amount <= 0)) {
    issues.push("Ability increases must be positive integers applied only to scores listed by the background.");
  }

  const amounts = increaseEntries.map(([, amount]) => amount);
  const validPattern =
    (increaseEntries.length === 2 && amounts.includes(2) && amounts.includes(1) && amounts.reduce((sum, value) => sum + value, 0) === 3) ||
    (increaseEntries.length === 3 && amounts.every((amount) => amount === 1));
  if (!validPattern) {
    issues.push("Choose +2 to one eligible ability and +1 to another, or +1 to all three eligible abilities.");
  }

  for (const [ability, amount] of increaseEntries) {
    const base = input.baseAbilityScores[ability];
    if (!Number.isInteger(base) || base < 1 || base + amount > 20) {
      issues.push(`The ${ability} score must be a valid integer and cannot exceed 20 after its increase.`);
    }
  }
  for (const [ability, score] of Object.entries(input.baseAbilityScores)) {
    if (!Number.isInteger(score) || score < 1 || score > 20) {
      issues.push(`The base ${ability} score must be an integer between 1 and 20.`);
    }
  }

  return {
    valid: issues.length === 0,
    issues,
    grantedOriginFeat: background.originFeat,
  };
}
