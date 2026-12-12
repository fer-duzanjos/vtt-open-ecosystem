import { getAbilityModifier } from "./ability-scores.js";
import type { AbilityName, AbilityScores } from "./ability-scores.js";
import { getProficiencyBonus } from "./proficiency.js";
import { getSavingThrowModifier, getSkillModifier } from "./skills.js";
import type { ProficiencyLevel, SkillName } from "./skills.js";

export type RollMode = "normal" | "advantage" | "disadvantage";

export interface D20CheckResult {
  readonly rolls: readonly [number] | readonly [number, number];
  readonly selectedRoll: number;
  readonly modifier: number;
  readonly total: number;
  readonly dc?: number;
  readonly success?: boolean;
}

export interface D20CheckOptions {
  readonly mode?: RollMode;
  readonly dc?: number;
  readonly random?: () => number;
}

export function rollD20Check(
  modifier: number,
  options: D20CheckOptions = {},
): D20CheckResult {
  if (!Number.isSafeInteger(modifier)) {
    throw new RangeError("Modifier must be a safe integer.");
  }
  if (options.dc !== undefined && (!Number.isSafeInteger(options.dc) || options.dc < 0)) {
    throw new RangeError("DC must be a non-negative safe integer.");
  }

  const mode = options.mode ?? "normal";
  if (mode !== "normal" && mode !== "advantage" && mode !== "disadvantage") {
    throw new RangeError("Unknown d20 roll mode.");
  }

  const random = options.random ?? Math.random;
  const roll = (): number => {
    const sample = random();
    if (!Number.isFinite(sample) || sample < 0 || sample >= 1) {
      throw new RangeError("random source must return a finite number in [0, 1).");
    }
    return Math.floor(sample * 20) + 1;
  };

  const rolls: readonly [number] | readonly [number, number] = mode === "normal"\n    ? [roll()]\n    : [roll(), roll()];
  const selectedRoll = mode === "advantage"
    ? Math.max(...rolls)
    : mode === "disadvantage"
      ? Math.min(...rolls)
      : rolls[0];
  const total = selectedRoll + modifier;

  return {
    rolls,
    selectedRoll,
    modifier,
    total,
    ...(options.dc === undefined ? {} : { dc: options.dc, success: total >= options.dc }),
  };
}

export function rollAbilityCheck(
  ability: AbilityName,
  scores: AbilityScores,
  options: D20CheckOptions = {},
): D20CheckResult {
  return rollD20Check(getAbilityModifier(scores[ability]), options);
}

export function rollSkillCheck(
  skill: SkillName,
  scores: AbilityScores,
  characterLevel: number,
  proficiency: ProficiencyLevel = "none",
  options: D20CheckOptions = {},
): D20CheckResult {
  const bonus = getProficiencyBonus(characterLevel);
  return rollD20Check(getSkillModifier(skill, scores, bonus, proficiency), options);
}

export function rollSavingThrow(
  ability: AbilityName,
  scores: AbilityScores,
  characterLevel: number,
  proficient: boolean,
  options: D20CheckOptions = {},
): D20CheckResult {
  const bonus = getProficiencyBonus(characterLevel);
  return rollD20Check(getSavingThrowModifier(ability, scores, bonus, proficient), options);
}
