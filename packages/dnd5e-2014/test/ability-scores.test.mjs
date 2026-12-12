import test from "node:test";
import assert from "node:assert/strict";
import { getAbilityModifier, getAllAbilityModifiers, getProficiencyBonus } from "../dist/index.js";

test("calculates positive, zero, and negative ability modifiers", () => {
  assert.equal(getAbilityModifier(20), 5);
  assert.equal(getAbilityModifier(10), 0);
  assert.equal(getAbilityModifier(8), -1);
  assert.equal(getAbilityModifier(1), -5);
});

test("rejects ability scores outside the supported range", () => {
  assert.throws(() => getAbilityModifier(0), RangeError);
  assert.throws(() => getAbilityModifier(31), RangeError);
  assert.throws(() => getAbilityModifier(10.5), RangeError);
});

test("calculates all six ability modifiers", () => {
  assert.deepEqual(getAllAbilityModifiers({
    strength: 8,
    dexterity: 14,
    constitution: 12,
    intelligence: 10,
    wisdom: 20,
    charisma: 13,
  }), {
    strength: -1,
    dexterity: 2,
    constitution: 1,
    intelligence: 0,
    wisdom: 5,
    charisma: 1,
  });
});

test("calculates 2014 proficiency bonus by character level", () => {
  assert.equal(getProficiencyBonus(1), 2);
  assert.equal(getProficiencyBonus(5), 3);
  assert.equal(getProficiencyBonus(9), 4);
  assert.equal(getProficiencyBonus(13), 5);
  assert.equal(getProficiencyBonus(17), 6);
});

test("rejects invalid character levels", () => {
  assert.throws(() => getProficiencyBonus(0), RangeError);
  assert.throws(() => getProficiencyBonus(21), RangeError);
});
