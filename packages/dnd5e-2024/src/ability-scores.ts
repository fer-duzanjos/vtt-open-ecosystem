import type { AbilityScore, Dnd5e2024AbilityScores } from "./backgrounds.js";

export type AbilityScoreGenerationMethod = "standard-array" | "point-cost" | "random-generation";

const STANDARD_ARRAY = [15, 14, 13, 12, 10, 8] as const;
const POINT_COSTS: Readonly<Record<number, number>> = {
  8: 0, 9: 1, 10: 2, 11: 3, 12: 4, 13: 5, 14: 7, 15: 9,
};

export interface AbilityScoreSetValidation {
  readonly valid: boolean;
  readonly issues: readonly string[];
  readonly pointCost?: number;
}

/** Validates six generated scores before they are assigned to abilities or increased by a background. */
export function validateDnd5e2024AbilityScoreSet(
  method: AbilityScoreGenerationMethod,
  scores: readonly number[],
): AbilityScoreSetValidation {
  const issues: string[] = [];
  if (scores.length !== 6 || scores.some((score) => !Number.isInteger(score))) {
    return { valid: false, issues: ["Exactly six integer ability scores are required."] };
  }

  if (method === "standard-array") {
    const actual = [...scores].sort((a, b) => b - a);
    if (actual.some((score, index) => score !== STANDARD_ARRAY[index])) {
      issues.push("The standard array must contain 15, 14, 13, 12, 10, and 8 exactly once.");
    }
  } else if (method === "point-cost") {
    if (scores.some((score) => score < 8 || score > 15)) {
      issues.push("Point-cost ability scores must each be between 8 and 15.");
    }
    const pointCost = scores.reduce((total, score) => total + (POINT_COSTS[score] ?? 0), 0);
    if (pointCost > 27) issues.push("Point-cost generation cannot spend more than 27 points.");
    return { valid: issues.length === 0, issues, pointCost };
  } else if (method === "random-generation") {
    if (scores.some((score) => score < 3 || score > 18)) {
      issues.push("Random-generation totals must each be between 3 and 18.");
    }
  } else {
    issues.push("Unknown ability-score generation method.");
  }

  return { valid: issues.length === 0, issues };
}

/** Assigns a validated six-score set to the six abilities in the supplied order. */
export function assignDnd5e2024AbilityScores(
  scores: readonly number[],
  assignments: Readonly<Record<AbilityScore, number>>,
): Dnd5e2024AbilityScores {
  if (scores.length !== 6 || scores.some((score) => !Number.isInteger(score))) {
    throw new RangeError("Exactly six integer scores are required.");
  }
  const assigned = Object.values(assignments);
  if (assigned.length !== 6 || assigned.some((index) => !Number.isInteger(index) || index < 0 || index > 5) ||
      new Set(assigned).size !== 6) {
    throw new RangeError("Each ability must be assigned one unique score index from 0 to 5.");
  }
  return Object.fromEntries(
    (Object.entries(assignments) as [AbilityScore, number][]).map(([ability, index]) => [ability, scores[index]]),
  ) as Dnd5e2024AbilityScores;
}

/** D&D ability modifier: floor((score - 10) / 2). */
export function getDnd5e2024AbilityModifier(score: number): number {
  if (!Number.isInteger(score) || score < 1 || score > 30) {
    throw new RangeError("Ability score must be an integer between 1 and 30.");
  }
  return Math.floor((score - 10) / 2);
}
