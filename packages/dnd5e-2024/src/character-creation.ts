import {
  assignDnd5e2024AbilityScores,
  validateDnd5e2024AbilityScoreSet,
  type AbilityScoreGenerationMethod,
} from "./ability-scores.js";
import {
  validateDnd5e2024BackgroundSelection,
  type AbilityScore,
  type Dnd5e2024AbilityIncreases,
  type Dnd5e2024AbilityScores,
} from "./backgrounds.js";
import {
  validateDnd5e2024CharacterBuild,
  type Dnd5e2024CharacterBuild,
} from "./character-build.js";

export interface Dnd5e2024CharacterCreationInput {
  readonly build: Dnd5e2024CharacterBuild;
  readonly generationMethod: AbilityScoreGenerationMethod;
  readonly generatedScores: readonly number[];
  readonly assignments: Readonly<Record<AbilityScore, number>>;
  readonly backgroundIncreases: Dnd5e2024AbilityIncreases;
}

export interface Dnd5e2024CharacterCreationValidation {
  readonly valid: boolean;
  readonly issues: readonly string[];
  readonly implementationWarnings: readonly string[];
  readonly abilityScoresBeforeBackground?: Dnd5e2024AbilityScores;
  readonly abilityScoresAfterBackground?: Dnd5e2024AbilityScores;
  readonly grantedOriginFeat?: string;
}

/**
 * Validates the ordered 2024 character-creation steps currently implemented:
 * build identity/options, score generation, score assignment, and background increases.
 * This is not a complete character sheet or a full rules implementation.
 */
export function validateDnd5e2024CharacterCreation(
  input: Dnd5e2024CharacterCreationInput,
): Dnd5e2024CharacterCreationValidation {
  const issues: string[] = [];
  const build = validateDnd5e2024CharacterBuild(input.build);
  issues.push(...build.issues.map((issue) => `${issue.field}: ${issue.message}`));
  const implementationWarnings = build.implementationWarnings;

  const generated = validateDnd5e2024AbilityScoreSet(input.generationMethod, input.generatedScores);
  issues.push(...generated.issues);

  if (!generated.valid || build.issues.length > 0) {
    return { valid: false, issues, implementationWarnings };
  }

  let beforeBackground: Dnd5e2024AbilityScores;
  try {
    beforeBackground = assignDnd5e2024AbilityScores(input.generatedScores, input.assignments);
  } catch (error) {
    return {
      valid: false,
      issues: [...issues, error instanceof Error ? error.message : "Ability score assignment is invalid."],
      implementationWarnings,
    };
  }

  const background = validateDnd5e2024BackgroundSelection({
    backgroundId: input.build.backgroundId,
    baseAbilityScores: beforeBackground,
    increases: input.backgroundIncreases,
  });
  issues.push(...background.issues);
  if (!background.valid) {
    return { valid: false, issues, implementationWarnings, abilityScoresBeforeBackground: beforeBackground };
  }

  const afterBackground = { ...beforeBackground };
  for (const [ability, amount] of Object.entries(input.backgroundIncreases) as [AbilityScore, number][]) {
    afterBackground[ability] += amount;
  }

  return {
    valid: true,
    issues: [],
    implementationWarnings,
    abilityScoresBeforeBackground: beforeBackground,
    abilityScoresAfterBackground: afterBackground,
    grantedOriginFeat: background.grantedOriginFeat,
  };
}
