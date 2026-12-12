import test from "node:test";
import assert from "node:assert/strict";
import {
  rollD20Check,
  rollAbilityCheck,
  rollSkillCheck,
  rollSavingThrow,
} from "../dist/index.js";

const sequence = (...values) => {
  let index = 0;
  return () => values[index++];
};

const scores = {
  strength: 8, dexterity: 14, constitution: 12,
  intelligence: 10, wisdom: 20, charisma: 13,
};

test("normal d20 check applies modifier and DC", () => {
  const result = rollD20Check(3, { dc: 15, random: sequence(0.59) });
  assert.deepEqual(result.rolls, [12]);
  assert.equal(result.selectedRoll, 12);
  assert.equal(result.total, 15);
  assert.equal(result.success, true);
});

test("advantage selects the higher die and disadvantage the lower", () => {
  const advantage = rollD20Check(2, { mode: "advantage", random: sequence(0.1, 0.8) });
  const disadvantage = rollD20Check(2, { mode: "disadvantage", random: sequence(0.1, 0.8) });
  assert.deepEqual(advantage.rolls, [3, 17]);
  assert.equal(advantage.total, 19);
  assert.equal(disadvantage.total, 5);
});

test("ability, skill, and saving throw checks use their correct modifiers", () => {
  assert.equal(rollAbilityCheck("wisdom", scores, { random: sequence(0) }).modifier, 5);
  assert.equal(rollSkillCheck("perception", scores, 4, "proficient", { random: sequence(0) }).modifier, 7);
  assert.equal(rollSavingThrow("wisdom", scores, 4, true, { random: sequence(0) }).modifier, 7);
});

test("natural 1 and 20 are not converted into automatic outcomes", () => {
  const naturalOne = rollD20Check(5, { dc: 10, random: sequence(0) });
  const naturalTwenty = rollD20Check(-5, { dc: 15, random: sequence(0.999999) });
  assert.equal(naturalOne.total, 6);
  assert.equal(naturalOne.success, false);
  assert.equal(naturalTwenty.total, 15);
  assert.equal(naturalTwenty.success, true);
});

test("rejects invalid modifiers, DCs, modes, and random samples", () => {
  assert.throws(() => rollD20Check(1.5), RangeError);
  assert.throws(() => rollD20Check(0, { dc: -1 }), RangeError);
  assert.throws(() => rollD20Check(0, { mode: "invalid", random: sequence(0) }), RangeError);
  assert.throws(() => rollD20Check(0, { random: () => 1 }), RangeError);
});
