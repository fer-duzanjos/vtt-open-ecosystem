import { getAllAbilityModifiers } from "./ability-scores.js";
import type { AbilityName, AbilityScores } from "./ability-scores.js";
import { getProficiencyBonus } from "./proficiency.js";
import { SKILL_ABILITIES, getSavingThrowModifier, getSkillModifier } from "./skills.js";
import type { ProficiencyLevel, SkillName } from "./skills.js";

export const DND5E_CLASSES = [
  "artificer", "barbarian", "bard", "cleric", "druid", "fighter",
  "monk", "paladin", "ranger", "rogue", "sorcerer", "warlock", "wizard",
] as const;
export type Dnd5eClassName = (typeof DND5E_CLASSES)[number];

export interface CharacterClassLevel {
  readonly className: Dnd5eClassName;
  readonly level: number;
}

export interface CharacterHitPoints {
  /** Current hit points; can be lower than zero in the rules domain. */
  readonly current: number;
  /** Maximum hit points, excluding temporary hit points. */
  readonly maximum: number;
  /** Temporary hit points are tracked separately and never added to maximum HP. */
  readonly temporary: number;
}

export interface CharacterCombatStats {
  /** Armor Class after equipment and effects have been resolved. */
  readonly armorClass: number;
  /** Walking speed in feet. Other movement modes can be added separately. */
  readonly speed: number;
  /** Situational or feature-based initiative bonus, excluding Dexterity. */
  readonly initiativeBonus: number;
  readonly hitPoints: CharacterHitPoints;
}

export interface Dnd5eCharacter {
  readonly id: string;
  readonly name: string;
  readonly classLevels: readonly CharacterClassLevel[];
  readonly abilityScores: AbilityScores;
  readonly savingThrowProficiencies: readonly AbilityName[];
  readonly skillProficiencies: Partial<Record<SkillName, Exclude<ProficiencyLevel, "none">>>;
  readonly combat?: CharacterCombatStats;
}

export interface CharacterDerivedStats {
  readonly level: number;
  readonly proficiencyBonus: number;
  readonly abilityModifiers: Record<AbilityName, number>;
  readonly savingThrowModifiers: Record<AbilityName, number>;
  readonly skillModifiers: Record<SkillName, number>;
  readonly initiative: number;
}

export function getCharacterLevel(classLevels: readonly CharacterClassLevel[]): number {
  if (!Array.isArray(classLevels) || classLevels.length === 0) {
    throw new RangeError("At least one class level is required.");
  }

  const seen = new Set<Dnd5eClassName>();
  let total = 0;
  for (const entry of classLevels) {
    if (!DND5E_CLASSES.includes(entry.className) || seen.has(entry.className)) {
      throw new RangeError("Class levels must use unique, supported class names.");
    }
    if (!Number.isSafeInteger(entry.level) || entry.level < 1 || entry.level > 20) {
      throw new RangeError("Each class level must be an integer between 1 and 20.");
    }
    seen.add(entry.className);
    total += entry.level;
  }
  if (total > 20) throw new RangeError("Total character level cannot exceed 20.");
  return total;
}

export function validateCharacterCombatStats(stats: CharacterCombatStats): void {
  if (!Number.isSafeInteger(stats.armorClass) || stats.armorClass < 0) {
    throw new RangeError("Armor Class must be a non-negative integer.");
  }
  if (!Number.isSafeInteger(stats.speed) || stats.speed < 0) {
    throw new RangeError("Speed must be a non-negative integer.");
  }
  if (!Number.isSafeInteger(stats.initiativeBonus)) {
    throw new RangeError("Initiative bonus must be an integer.");
  }
  const hp = stats.hitPoints;
  if (!Number.isSafeInteger(hp.maximum) || hp.maximum < 1) {
    throw new RangeError("Maximum hit points must be a positive integer.");
  }
  if (!Number.isSafeInteger(hp.current) || hp.current < -hp.maximum || hp.current > hp.maximum) {
    throw new RangeError("Current hit points must be an integer no lower than negative maximum HP.");
  }
  if (!Number.isSafeInteger(hp.temporary) || hp.temporary < 0) {
    throw new RangeError("Temporary hit points must be a non-negative integer.");
  }
}

export function getCharacterDerivedStats(character: Dnd5eCharacter): CharacterDerivedStats {
  if (!character.id.trim()) throw new RangeError("Character id is required.");
  if (!character.name.trim()) throw new RangeError("Character name is required.");

  const level = getCharacterLevel(character.classLevels);
  if (character.combat) validateCharacterCombatStats(character.combat);

  const proficiencyBonus = getProficiencyBonus(level);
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
    level,
    proficiencyBonus,
    abilityModifiers,
    savingThrowModifiers,
    skillModifiers,
    initiative: abilityModifiers.dexterity + (character.combat?.initiativeBonus ?? 0),
  };
}
