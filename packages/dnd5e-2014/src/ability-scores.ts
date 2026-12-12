export const ABILITY_NAMES = [
  "strength",
  "dexterity",
  "constitution",
  "intelligence",
  "wisdom",
  "charisma",
] as const;

export type AbilityName = (typeof ABILITY_NAMES)[number];
export type AbilityScores = Record<AbilityName, number>;

export function getAbilityModifier(score: number): number {
  if (!Number.isSafeInteger(score) || score < 1 || score > 30) {
    throw new RangeError("Ability score must be an integer between 1 and 30.");
  }

  return Math.floor((score - 10) / 2);
}

export function getAllAbilityModifiers(scores: AbilityScores): Record<AbilityName, number> {
  return {
    strength: getAbilityModifier(scores.strength),
    dexterity: getAbilityModifier(scores.dexterity),
    constitution: getAbilityModifier(scores.constitution),
    intelligence: getAbilityModifier(scores.intelligence),
    wisdom: getAbilityModifier(scores.wisdom),
    charisma: getAbilityModifier(scores.charisma),
  };
}
