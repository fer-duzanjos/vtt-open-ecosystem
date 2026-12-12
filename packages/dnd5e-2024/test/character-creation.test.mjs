import test from "node:test";
import assert from "node:assert/strict";
import { validateDnd5e2024CharacterCreation } from "../dist/index.js";

const assignments = {
  strength: 0, dexterity: 1, constitution: 2,
  intelligence: 3, wisdom: 4, charisma: 5,
};

const build = {
  id: "character-1",
  name: "Test Character",
  level: 1,
  classId: "class-druid",
  speciesId: "species-elf",
  backgroundId: "background-acolyte",
};

test("validates a complete level-one creation sequence and applies background increases", () => {
  const result = validateDnd5e2024CharacterCreation({
    build,
    generationMethod: "standard-array",
    generatedScores: [15, 14, 13, 12, 10, 8],
    assignments,
    backgroundIncreases: { wisdom: 2, charisma: 1 },
  });
  assert.equal(result.valid, true);
  assert.deepEqual(result.abilityScoresBeforeBackground, {
    strength: 15, dexterity: 14, constitution: 13,
    intelligence: 12, wisdom: 10, charisma: 8,
  });
  assert.deepEqual(result.abilityScoresAfterBackground, {
    strength: 15, dexterity: 14, constitution: 13,
    intelligence: 12, wisdom: 12, charisma: 9,
  });
  assert.equal(result.grantedOriginFeat, "Magic Initiate (Cleric)");
  assert.equal(result.implementationWarnings.length, 1);
  assert.match(result.implementationWarnings[0], /metadata-only/);
});

test("rejects invalid generation before attempting assignment", () => {
  const result = validateDnd5e2024CharacterCreation({
    build,
    generationMethod: "standard-array",
    generatedScores: [15, 15, 13, 12, 10, 8],
    assignments,
    backgroundIncreases: { wisdom: 2, charisma: 1 },
  });
  assert.equal(result.valid, false);
  assert.ok(result.issues.some((issue) => issue.includes("standard array")));
});

test("rejects invalid score assignment", () => {
  const result = validateDnd5e2024CharacterCreation({
    build,
    generationMethod: "standard-array",
    generatedScores: [15, 14, 13, 12, 10, 8],
    assignments: { ...assignments, charisma: 4 },
    backgroundIncreases: { wisdom: 2, charisma: 1 },
  });
  assert.equal(result.valid, false);
  assert.ok(result.issues.some((issue) => issue.includes("unique score index")));
});

test("rejects background increases that do not match the selected background", () => {
  const result = validateDnd5e2024CharacterCreation({
    build,
    generationMethod: "standard-array",
    generatedScores: [15, 14, 13, 12, 10, 8],
    assignments,
    backgroundIncreases: { strength: 2, wisdom: 1 },
  });
  assert.equal(result.valid, false);
  assert.equal(result.abilityScoresAfterBackground, undefined);
});

test("rejects invalid build selections and does not return a character preview", () => {
  const result = validateDnd5e2024CharacterCreation({
    build: { ...build, classId: "class-not-real" },
    generationMethod: "standard-array",
    generatedScores: [15, 14, 13, 12, 10, 8],
    assignments,
    backgroundIncreases: { wisdom: 2, charisma: 1 },
  });
  assert.equal(result.valid, false);
  assert.equal(result.abilityScoresAfterBackground, undefined);
});
