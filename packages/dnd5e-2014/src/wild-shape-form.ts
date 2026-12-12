import type { AbilityName, AbilityScores } from "./ability-scores.js";
import { ABILITY_NAMES, getAbilityModifier } from "./ability-scores.js";
import type { Dnd5eCharacter } from "./character.js";
import { getCharacterDerivedStats } from "./character.js";
import type { ProficiencyLevel, SkillName } from "./skills.js";
import { SKILL_ABILITIES } from "./skills.js";

export interface WildShapeCreatureProfile {
  readonly name: string;
  readonly abilityScores: AbilityScores;
  readonly armorClass: number;
  readonly walkingSpeed: number;
  readonly flyingSpeed?: number;
  readonly swimmingSpeed?: number;
  readonly hitPoints: number;
  readonly proficiencyBonus: number;
  readonly skillProficiencies?: Partial<Record<SkillName, Exclude<ProficiencyLevel, "none">>>;
  readonly savingThrowProficiencies?: readonly AbilityName[];
  readonly senses?: readonly string[];
  readonly canSpeak: boolean;
}

export interface WildShapeResolvedForm {
  readonly name: string;
  readonly abilityScores: AbilityScores;
  readonly abilityModifiers: Record<AbilityName, number>;
  readonly armorClass: number;
  readonly walkingSpeed: number;
  readonly flyingSpeed: number;
  readonly swimmingSpeed: number;
  readonly hitPointsMaximum: number;
  readonly proficiencyBonus: number;
  readonly skillModifiers: Record<SkillName, number>;
  readonly savingThrowModifiers: Record<AbilityName, number>;
  readonly senses: readonly string[];
  readonly canSpeak: boolean;
  readonly canCastSpells: false;
}

/**
 * Resolves the 2014 Wild Shape form: physical statistics come from the beast,
 * mental scores remain the druid's, and proficiency bonuses use the higher
 * applicable modifier. The caller retains the original character and HP pool.
 */
export function resolveWildShapeForm(
  character: Dnd5eCharacter,
  beast: WildShapeCreatureProfile,
): WildShapeResolvedForm {
  const characterStats = getCharacterDerivedStats(character);
  validateBeastProfile(beast);
  const abilityScores: AbilityScores = {
    ...beast.abilityScores,
    intelligence: character.abilityScores.intelligence,
    wisdom: character.abilityScores.wisdom,
    charisma: character.abilityScores.charisma,
  };
  const abilityModifiers = Object.fromEntries(
    ABILITY_NAMES.map((ability) => [ability, getAbilityModifier(abilityScores[ability])]),
  ) as Record<AbilityName, number>;
  const skills = Object.keys(SKILL_ABILITIES) as SkillName[];
  const skillModifiers = Object.fromEntries(skills.map((skill) => {
    const characterProficiency = character.skillProficiencies[skill] ?? "none";
    const beastProficiency = beast.skillProficiencies?.[skill] ?? "none";
    const characterBonus = proficiencyValue(characterProficiency, characterStats.proficiencyBonus);
    const beastBonus = proficiencyValue(beastProficiency, beast.proficiencyBonus);
    return [skill, abilityModifiers[SKILL_ABILITIES[skill]] + Math.max(characterBonus, beastBonus)];
  })) as Record<SkillName, number>;
  const savingThrowModifiers = Object.fromEntries(ABILITY_NAMES.map((ability) => {
    const characterHas = character.savingThrowProficiencies.includes(ability);
    const beastHas = beast.savingThrowProficiencies?.includes(ability) ?? false;
    const proficiency = Math.max(
      characterHas ? characterStats.proficiencyBonus : 0,
      beastHas ? beast.proficiencyBonus : 0,
    );
    return [ability, abilityModifiers[ability] + proficiency];
  })) as Record<AbilityName, number>;
  return {
    name: beast.name,
    abilityScores,
    abilityModifiers,
    armorClass: beast.armorClass,
    walkingSpeed: beast.walkingSpeed,
    flyingSpeed: beast.flyingSpeed ?? 0,
    swimmingSpeed: beast.swimmingSpeed ?? 0,
    hitPointsMaximum: beast.hitPoints,
    proficiencyBonus: Math.max(characterStats.proficiencyBonus, beast.proficiencyBonus),
    skillModifiers,
    savingThrowModifiers,
    senses: [...(beast.senses ?? [])],
    canSpeak: beast.canSpeak,
    canCastSpells: false,
  };
}

function proficiencyValue(level: ProficiencyLevel, bonus: number): number {
  if (level === "none") return 0;
  if (level === "proficient") return bonus;
  if (level === "expertise") return bonus * 2;
  throw new RangeError("Unknown proficiency level.");
}

function validateBeastProfile(beast: WildShapeCreatureProfile): void {
  if (!beast || typeof beast.name !== "string" || !beast.name.trim()) {
    throw new RangeError("Beast form requires a name.");
  }
  for (const ability of ABILITY_NAMES) {
    const score = beast.abilityScores?.[ability];
    if (!Number.isSafeInteger(score) || score < 1 || score > 30) {
      throw new RangeError("Beast form contains an invalid ability score.");
    }
  }
  for (const [label, value] of Object.entries({
    armorClass: beast.armorClass,
    walkingSpeed: beast.walkingSpeed,
    flyingSpeed: beast.flyingSpeed ?? 0,
    swimmingSpeed: beast.swimmingSpeed ?? 0,
    hitPoints: beast.hitPoints,
  })) {
    if (!Number.isSafeInteger(value) || value < (label === "hitPoints" ? 1 : 0)) {
      throw new RangeError(`Beast form ${label} must be a valid non-negative integer.`);
    }
  }
  if (!Number.isSafeInteger(beast.proficiencyBonus) || beast.proficiencyBonus < 0 ||
      typeof beast.canSpeak !== "boolean") {
    throw new RangeError("Beast form proficiency bonus or speech capability is invalid.");
  }
}
