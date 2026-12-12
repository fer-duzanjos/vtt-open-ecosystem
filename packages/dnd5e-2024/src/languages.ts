export const DND5E_2024_STANDARD_LANGUAGES = [
  "common-sign-language",
  "draconic",
  "dwarvish",
  "elvish",
  "giant",
  "gnomish",
  "goblin",
  "halfling",
  "orc",
] as const;

export const DND5E_2024_RARE_LANGUAGES = [
  "abyssal",
  "celestial",
  "deep-speech",
  "druidic",
  "infernal",
  "primordial",
  "sylvan",
  "thieves-cant",
  "undercommon",
] as const;

export type Dnd5e2024StandardLanguage = typeof DND5E_2024_STANDARD_LANGUAGES[number];
export type Dnd5e2024RareLanguage = typeof DND5E_2024_RARE_LANGUAGES[number];

export interface Dnd5e2024LanguageSelection {
  readonly valid: boolean;
  readonly issues: readonly string[];
  readonly knownLanguages: readonly string[];
}

/**
 * Validates the two language choices made during 2024 character origin.
 * Common is granted automatically. Rare languages and feature-granted extras
 * are intentionally handled outside this basic origin-choice validator.
 */
export function validateDnd5e2024LanguageSelection(
  choices: readonly string[],
): Dnd5e2024LanguageSelection {
  const issues: string[] = [];
  if (choices.length !== 2) {
    issues.push("Choose exactly two additional languages from the Standard Languages table.");
  }
  if (choices.some((language) => !(DND5E_2024_STANDARD_LANGUAGES as readonly string[]).includes(language))) {
    issues.push("Additional origin languages must come from the 2024 Standard Languages table.");
  }
  if (new Set(choices).size !== choices.length) {
    issues.push("The two additional language choices must be different.");
  }
  return {
    valid: issues.length === 0,
    issues,
    knownLanguages: issues.length === 0 ? ["common", ...choices] : [],
  };
}
