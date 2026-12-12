import { getAbilityModifier } from "./ability-scores.js";
import type { AbilityName, AbilityScores } from "./ability-scores.js";

export const SKILL_ABILITIES = {
  acrobatics: "dexterity",
  animalHandling: "wisdom",
  arcana: "intelligence",
  athletics: "strength",
  deception: "charisma",
  history: "intelligence",
  insight: "wisdom",
  intimidation: "charisma",
  investigation: "intelligence",
  medicine: "wisdom",
  nature: "intelligence",
  perception: "wisdom",
  performance: "charisma",
  persuasion: "charisma",
  religion: "intelligence",
  sleightOfHand: "dexterity",
  stealth: "dexterity",
  survival: "wisdom",
} as const satisfies Record<string, AbilityName>;

export type SkillName = keyof typeof SKILL_ABILITIES;
export type ProficiencyLevel = "none" | "proficient" | "expertise";

export function getSkillModifier(
  skill: SkillName,
  scores: AbilityScores,
  proficiencyBonus: number,
  proficiency: ProficiencyLevel = "none",
): number {
  assertProficiencyBonus(proficiencyBonus);
  const ability = SKILL_ABILITIES[skill];
  const abilityModifier = getAbilityModifier(scores[ability]);

  if (proficiency === "none") return abilityModifier;
  if (proficiency === "proficient") return abilityModifier + proficiencyBonus;
  if (proficiency === "expertise") return abilityModifier + proficiencyBonus * 2;

  throw new RangeError("Unknown proficiency level.");
}

export function getSavingThrowModifier(
  ability: AbilityName,
  scores: AbilityScores,
  proficiencyBonus: number,
  proficient: boolean,
): number {
  assertProficiencyBonus(proficiencyBonus);
  return getAbilityModifier(scores[ability]) + (proficient ? proficiencyBonus : 0);
}

function assertProficiencyBonus(value: number): void {
  if (!Number.isSafeInteger(value) || value < 0) {
    throw new RangeError("Proficiency bonus must be a non-negative safe integer.");
  }
}
