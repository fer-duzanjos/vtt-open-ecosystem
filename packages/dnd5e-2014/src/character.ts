import { getAllAbilityModifiers } from "./ability-scores.js";
import type { AbilityName, AbilityScores } from "./ability-scores.js";
import { getProficiencyBonus } from "./proficiency.js";
import { SKILL_ABILITIES, getSavingThrowModifier, getSkillModifier } from "./skills.js";
import type { ProficiencyLevel, SkillName } from "./skills.js";

export interface Dnd5eCharacter {
  id: string;
  name: string;
  /** Total character level. Multiclass levels are combined. */
  level: number;
  abilityScores: AbilityScores;
  savingThrowProficiencies: AbilityName[];
  skillProficiencies: Partial<Record<SkillName, Exclude<ProficiencyLevel, "none">>>;
}

export interface CharacterDerivedStats {
  proficiencyBonus: number;
  abilityModifiers: Record<AbilityName, number>;
  savingThrowModifiers: Record<AbilityName, number>;
  skillModifiers: Record<SkillName, number>;
}

export function getCharacterDerivedStats(character: Dnd5eCharacter): CharacterDerivedStats {
  if (!character.id.trim()) throw new RangeError("Character id is required.");
  if (!character.name.trim()) throw new RangeError("Character name is required.");

  const proficiencyBonus = getProficiencyBonus(character.level);
  const abilityModifiers = getAllAbilityModifiers(character.abilityScores);
  const savingThrowProficiencies = new Set(character.savingThrowProficiencies);

  const savingThrowModifiers = Object.fromEntries(
    (Object.keys(abilityModifiers) as AbilityName[]).map((ability) => [
      ability,
      getSavingThrowModifier(
        ability,
        character.abilityScores,
        proficiencyBonus,
        savingThrowProficiencies.has(ability),
      ),
    ]),
  ) as Record<AbilityName, number>;

  const skillModifiers = Object.fromEntries(
    (Object.keys(SKILL_ABILITIES) as SkillName[]).map((skill) => [
      skill,
      getSkillModifier(
        skill,
        character.abilityScores,
        proficiencyBonus,
        character.skillProficiencies[skill] ?? "none",
      ),
    ]),
  ) as Record<SkillName, number>;

  return {
    proficiencyBonus,
    abilityModifiers,
    savingThrowModifiers,
    skillModifiers,
  };
}
