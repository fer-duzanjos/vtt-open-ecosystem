/**
 * D&D 5e (2014) proficiency bonus by total character level.
 * Multiclass characters use their combined character level.
 */
export function getProficiencyBonus(characterLevel: number): number {
  if (!Number.isSafeInteger(characterLevel) || characterLevel < 1 || characterLevel > 20) {
    throw new RangeError("Character level must be an integer between 1 and 20.");
  }

  return Math.ceil(characterLevel / 4) + 1;
}
