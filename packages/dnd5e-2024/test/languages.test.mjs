import test from "node:test";
import assert from "node:assert/strict";
import {
  DND5E_2024_RARE_LANGUAGES,
  DND5E_2024_STANDARD_LANGUAGES,
  validateDnd5e2024LanguageSelection,
} from "../dist/index.js";

test("grants Common and accepts two distinct standard language choices", () => {
  const result = validateDnd5e2024LanguageSelection(["elvish", "dwarvish"]);
  assert.equal(result.valid, true);
  assert.deepEqual(result.knownLanguages, ["common", "elvish", "dwarvish"]);
});

test("rejects a missing or extra language choice", () => {
  assert.equal(validateDnd5e2024LanguageSelection(["elvish"]).valid, false);
  assert.equal(validateDnd5e2024LanguageSelection(["elvish", "dwarvish", "orc"]).valid, false);
});

test("rejects duplicate choices", () => {
  const result = validateDnd5e2024LanguageSelection(["elvish", "elvish"]);
  assert.equal(result.valid, false);
  assert.ok(result.issues.some((issue) => issue.includes("different")));
});

test("rejects Common as an additional choice and rare languages in the standard choice step", () => {
  assert.equal(validateDnd5e2024LanguageSelection(["common", "elvish"]).valid, false);
  assert.equal(validateDnd5e2024LanguageSelection(["druidic", "elvish"]).valid, false);
});

test("catalogs match the SRD standard and rare language sets", () => {
  assert.deepEqual([...DND5E_2024_STANDARD_LANGUAGES], [
    "common-sign-language", "draconic", "dwarvish", "elvish", "giant",
    "gnomish", "goblin", "halfling", "orc",
  ]);
  assert.deepEqual([...DND5E_2024_RARE_LANGUAGES], [
    "abyssal", "celestial", "deep-speech", "druidic", "infernal",
    "primordial", "sylvan", "thieves-cant", "undercommon",
  ]);
});
