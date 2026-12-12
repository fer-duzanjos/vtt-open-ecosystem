import test from "node:test";
import assert from "node:assert/strict";
import { validateDnd5e2024CharacterBuild } from "../dist/index.js";

const validLevelOneBuild = {
  id: "character-1",
  name: "Adventurer",
  level: 1,
  classId: "class-druid",
  speciesId: "species-elf",
  backgroundId: "background-acolyte",
};

test("accepts a level-one character with catalogued class, species, and background", () => {
  const result = validateDnd5e2024CharacterBuild(validLevelOneBuild);
  assert.equal(result.valid, true);
  assert.deepEqual(result.issues, []);
  assert.equal(result.implementationWarnings.length, 1);
});

test("accepts a subclass belonging to the selected class at level three", () => {
  const result = validateDnd5e2024CharacterBuild({
    ...validLevelOneBuild,
    level: 3,
    subclassId: "subclass-druid-circle-of-the-land",
  });
  assert.equal(result.valid, true);
});

test("rejects a subclass belonging to another class", () => {
  const result = validateDnd5e2024CharacterBuild({
    ...validLevelOneBuild,
    level: 3,
    subclassId: "subclass-cleric-life-domain",
  });
  assert.equal(result.valid, false);
  assert.ok(result.issues.some((issue) => issue.code === "subclass-class-mismatch"));
});

test("rejects subclass selection before level three", () => {
  const result = validateDnd5e2024CharacterBuild({
    ...validLevelOneBuild,
    subclassId: "subclass-druid-circle-of-the-land",
  });
  assert.ok(result.issues.some((issue) => issue.code === "subclass-level-too-low"));
});

test("requires a subclass at level three or above in this single-class flow", () => {
  const result = validateDnd5e2024CharacterBuild({ ...validLevelOneBuild, level: 3 });
  assert.ok(result.issues.some((issue) => issue.code === "subclass-required"));
});

test("rejects unknown and wrongly typed catalog options", () => {
  const unknown = validateDnd5e2024CharacterBuild({ ...validLevelOneBuild, speciesId: "species-unknown" });
  assert.ok(unknown.issues.some((issue) => issue.code === "unknown-option"));
  const wrongType = validateDnd5e2024CharacterBuild({ ...validLevelOneBuild, speciesId: "class-druid" });
  assert.ok(wrongType.issues.some((issue) => issue.code === "wrong-option-type"));
});

test("rejects invalid identity and level", () => {
  const result = validateDnd5e2024CharacterBuild({ ...validLevelOneBuild, id: " ", level: 21 });
  assert.ok(result.issues.some((issue) => issue.code === "invalid-identity"));
  assert.ok(result.issues.some((issue) => issue.code === "invalid-level"));
});
