import type { CharacterHitPoints } from "./character.js";

export interface DamageApplication {
  readonly hitPoints: CharacterHitPoints;
  readonly damageAppliedToTemporary: number;
  readonly damageAppliedToCurrent: number;
  /** Damage left after current and temporary HP reach zero; death rules are handled separately. */
  readonly excessDamage: number;
}

export function applyDamage(
  hitPoints: CharacterHitPoints,
  damage: number,
): DamageApplication {
  validateHitPoints(hitPoints);
  if (!Number.isSafeInteger(damage) || damage < 0) {
    throw new RangeError("Damage must be a non-negative integer.");
  }

  const damageAppliedToTemporary = Math.min(hitPoints.temporary, damage);
  const afterTemporary = damage - damageAppliedToTemporary;
  const damageAppliedToCurrent = Math.min(hitPoints.current, afterTemporary);
  const excessDamage = afterTemporary - damageAppliedToCurrent;

  return {
    hitPoints: {
      current: hitPoints.current - damageAppliedToCurrent,
      maximum: hitPoints.maximum,
      temporary: hitPoints.temporary - damageAppliedToTemporary,
    },
    damageAppliedToTemporary,
    damageAppliedToCurrent,
    excessDamage,
  };
}

export function applyHealing(
  hitPoints: CharacterHitPoints,
  healing: number,
): CharacterHitPoints {
  validateHitPoints(hitPoints);
  if (!Number.isSafeInteger(healing) || healing < 0) {
    throw new RangeError("Healing must be a non-negative integer.");
  }
  return {
    ...hitPoints,
    current: Math.min(hitPoints.maximum, Math.max(0, hitPoints.current) + healing),
  };
}

export function replaceTemporaryHitPoints(
  currentTemporary: number,
  newTemporary: number,
  choice: "keep" | "replace",
): number {
  if (!Number.isSafeInteger(currentTemporary) || currentTemporary < 0) {
    throw new RangeError("Current temporary hit points must be a non-negative integer.");
  }
  if (!Number.isSafeInteger(newTemporary) || newTemporary < 0) {
    throw new RangeError("New temporary hit points must be a non-negative integer.");
  }
  if (choice !== "keep" && choice !== "replace") {
    throw new RangeError("Choice must be keep or replace.");
  }
  return choice === "keep" ? currentTemporary : newTemporary;
}

function validateHitPoints(hitPoints: CharacterHitPoints): void {
  if (!Number.isSafeInteger(hitPoints.maximum) || hitPoints.maximum < 1) {
    throw new RangeError("Maximum hit points must be a positive integer.");
  }
  if (!Number.isSafeInteger(hitPoints.current) || hitPoints.current < 0 || hitPoints.current > hitPoints.maximum) {
    throw new RangeError("Current hit points must be between zero and maximum HP.");
  }
  if (!Number.isSafeInteger(hitPoints.temporary) || hitPoints.temporary < 0) {
    throw new RangeError("Temporary hit points must be a non-negative integer.");
  }
}
