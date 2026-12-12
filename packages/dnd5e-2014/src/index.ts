export {
  ABILITY_NAMES,
  getAbilityModifier,
  getAllAbilityModifiers,
} from "./ability-scores.js";
export type { AbilityName, AbilityScores } from "./ability-scores.js";
export { getProficiencyBonus } from "./proficiency.js";
export {
  SKILL_ABILITIES,
  getSkillModifier,
  getSavingThrowModifier,
} from "./skills.js";
export type { SkillName, ProficiencyLevel } from "./skills.js";
export {
  DND5E_CLASSES,
  getCharacterLevel,
  validateCharacterCombatStats,
  getCharacterDerivedStats,
} from "./character.js";
export type {
  Dnd5eClassName,
  CharacterClassLevel,
  CharacterHitPoints,
  CharacterCombatStats,
  Dnd5eCharacter,
  CharacterDerivedStats,
} from "./character.js";

export {
  rollD20Check,
  rollAbilityCheck,
  rollSkillCheck,
  rollSavingThrow,
} from "./checks.js";
export type { RollMode, D20CheckResult, D20CheckOptions } from "./checks.js";

export { applyDamage, applyHealing, replaceTemporaryHitPoints } from "./hit-points.js";
export type { DamageApplication } from "./hit-points.js";
export { groupInitiative } from "./initiative.js";
export type { InitiativeCombatant, InitiativeGroup } from "./initiative.js";
export { resolveDeathSavingThrow, recordDamageWhileDying } from "./death-saves.js";
export type { DeathState, DeathSavingThrowState, DeathSavingThrowResult } from "./death-saves.js";
export { rollAttackRoll } from "./attacks.js";
export type { AttackRollResult } from "./attacks.js";
export { DAMAGE_TYPES, adjustDamage } from "./damage.js";
export type { DamageType, DamageDefenses, DamageAdjustment } from "./damage.js";
export { getWildShapeLimits, canUseWildShapeForm, applyWildShapeDamage, revertWildShape } from "./wild-shape.js";
export type { WildShapeLimits, BeastFormCandidate, WildShapeHitPointState, WildShapeDamageResult } from "./wild-shape.js";
export { getRageProgression, canEnterRage, shouldEndRageAtTurnEnd, getRageDamageBonus, getRageBenefits, getRageDamageDefenses, getRageStrengthRollMode } from "./rage.js";
export type { RageProgression, RageTurnActivity } from "./rage.js";

export { resolveWildShapeForm } from "./wild-shape-form.js";
export type { WildShapeCreatureProfile, WildShapeResolvedForm } from "./wild-shape-form.js";

export { resolveCharacterOptions } from "./character-options.js";
export type { CharacterActionCost, CharacterOptionDefinition, CharacterOptionAvailabilityInput, CharacterOptionStatus, ResolvedCharacterOption, CharacterOptionAvailability } from "./character-options.js";

export { resolveSpellCast, validateSpellcastingState } from "./spellcasting.js";
export type { SpellAccess, SpellcastingResourceKind, CharacterSpellEntry, SpellSlotPool, CharacterSpellcastingState, SpellCastStatus, SpellCastResolution } from "./spellcasting.js";

export { getMulticlassSpellSlotProgression } from "./multiclass-spell-slots.js";
export type { SpellSlotProgression, MulticlassSpellcastingContribution, MulticlassSpellSlotProgression } from "./multiclass-spell-slots.js";

export { DND5E_2014_SRD_SOURCE, DND5E_2014_SRD_CATALOG_ENTRIES, DND5E_2014_SRD_CATALOG } from "./srd-catalog.js";
