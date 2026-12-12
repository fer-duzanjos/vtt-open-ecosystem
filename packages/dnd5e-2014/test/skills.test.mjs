import test from "node:test";
import assert from "node:assert/strict";
import { getSkillModifier, getSavingThrowModifier } from "../dist/index.js";

const scores = {
  strength: 8,
  dexterity: 14,
  constitution: 12,
  intelligence: 10,
  wisdom: 20,
  charisma: 13,
};

test("calculates an unproficient skill using its associated ability", () => {
  assert.equal(getSkillModifier("perception", scores, 3), 5);
  assert.equal(getSkillModifier("athletics", scores, 3), -1);
});

test("adds proficiency and expertise bonuses", () => {
  assert.equal(getSkillModifier("perception", scores, 3, "proficient"), 8);
  assert.equal(getSkillModifier("perception", scores, 3, "expertise"), 11);
});

test("calculates proficient and unproficient saving throws", () => {
  assert.equal(getSavingThrowModifier("wisdom", scores, 3, true), 8);
  assert.equal(getSavingThrowModifier("strength", scores, 3, false), -1);
});

test("rejects invalid proficiency bonuses", () => {
  assert.throws(() => getSkillModifier("perception", scores, -1), RangeError);
  assert.throws(() => getSavingThrowModifier("wisdom", scores, 1.5, false), RangeError);
});
