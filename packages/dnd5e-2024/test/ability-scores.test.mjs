import test from "node:test";
import assert from "node:assert/strict";
import {
  validateDnd5e2024AbilityScoreSet,
  assignDnd5e2024AbilityScores,
  getDnd5e2024AbilityModifier,
} from "../dist/index.js";

test("validates the standard array regardless of order", () => {
  assert.equal(validateDnd5e2024AbilityScoreSet("standard-array", [8, 15, 10, 13, 12, 14]).valid, true);
  assert.equal(validateDnd5e2024AbilityScoreSet("standard-array", [15, 15, 10, 13, 12, 8]).valid, false);
});

test("validates point-cost scores and reports the spend", () => {
  const result = validateDnd5e2024AbilityScoreSet("point-cost", [15, 14, 13, 12, 10, 8]);
  assert.equal(result.valid, true);
  assert.equal(result.pointCost, 27);
  assert.equal(validateDnd5e2024AbilityScoreSet("point-cost", [15, 15, 15, 15, 15, 15]).valid, false);
});

test("validates random-generation totals within 3 to 18", () => {
  assert.equal(validateDnd5e2024AbilityScoreSet("random-generation", [18, 16, 14, 12, 10, 3]).valid, true);
  assert.equal(validateDnd5e2024AbilityScoreSet("random-generation", [19, 16, 14, 12, 10, 3]).valid, false);
});

test("assigns each generated score to exactly one ability", () => {
  const assigned = assignDnd5e2024AbilityScores([15, 14, 13, 12, 10, 8], {
    strength: 5, dexterity: 3, constitution: 4,
    intelligence: 1, wisdom: 0, charisma: 2,
  });
  assert.deepEqual(assigned, {
    strength: 8, dexterity: 12, constitution: 10,
    intelligence: 14, wisdom: 15, charisma: 13,
  });
  assert.throws(() => assignDnd5e2024AbilityScores([1, 2, 3, 4, 5, 6], {
    strength: 0, dexterity: 0, constitution: 2,
    intelligence: 3, wisdom: 4, charisma: 5,
  }), RangeError);
});

test("calculates ability modifiers using floor division", () => {
  assert.equal(getDnd5e2024AbilityModifier(8), -1);
  assert.equal(getDnd5e2024AbilityModifier(9), -1);
  assert.equal(getDnd5e2024AbilityModifier(10), 0);
  assert.equal(getDnd5e2024AbilityModifier(20), 5);
  assert.throws(() => getDnd5e2024AbilityModifier(0), RangeError);
});
