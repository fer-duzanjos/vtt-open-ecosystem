import test from "node:test";
import assert from "node:assert/strict";
import { getCharacterDerivedStats, getCharacterLevel, validateCharacterCombatStats } from "../dist/index.js";

const character = {
  id: "char-1",
  name: "Test Character",
  classLevels: [{ className: "druid", level: 4 }],
  abilityScores: {
    strength: 8, dexterity: 14, constitution: 12,
    intelligence: 10, wisdom: 20, charisma: 13,
  },
  savingThrowProficiencies: ["intelligence", "wisdom"],
  skillProficiencies: { perception: "proficient", stealth: "expertise" },
  combat: {
    armorClass: 14,
    speed: 30,
    initiativeBonus: 1,
    hitPoints: { current: 22, maximum: 30, temporary: 4 },
  },
};

test("derives level, proficiency, ability, saving throw, skill, and initiative stats", () => {
  const stats = getCharacterDerivedStats(character);
  assert.equal(stats.level, 4);
  assert.equal(stats.proficiencyBonus, 2);
  assert.deepEqual(stats.abilityModifiers, {
    strength: -1, dexterity: 2, constitution: 1,
    intelligence: 0, wisdom: 5, charisma: 1,
  });
  assert.deepEqual(stats.savingThrowModifiers, {
    strength: -1, dexterity: 2, constitution: 1,
    intelligence: 2, wisdom: 7, charisma: 1,
  });
  assert.equal(stats.skillModifiers.perception, 7);
  assert.equal(stats.skillModifiers.stealth, 6);
  assert.equal(stats.initiative, 3);
});

test("multiclass level is the sum of class levels", () => {
  assert.equal(getCharacterLevel([
    { className: "fighter", level: 2 },
    { className: "wizard", level: 3 },
  ]), 5);
  assert.equal(getCharacterDerivedStats({
    ...character,
    classLevels: [{ className: "fighter", level: 2 }, { className: "wizard", level: 3 }],
  }).proficiencyBonus, 3);
});

test("rejects invalid class level combinations", () => {
  assert.throws(() => getCharacterLevel([]), RangeError);
  assert.throws(() => getCharacterLevel([{ className: "druid", level: 0 }]), RangeError);
  assert.throws(() => getCharacterLevel([
    { className: "druid", level: 2 }, { className: "druid", level: 1 },
  ]), RangeError);
  assert.throws(() => getCharacterLevel([
    { className: "druid", level: 11 }, { className: "wizard", level: 10 },
  ]), RangeError);
});

test("validates combat stats and keeps temporary HP separate", () => {
  validateCharacterCombatStats(character.combat);
  assert.equal(character.combat.hitPoints.maximum, 30);
  assert.equal(character.combat.hitPoints.temporary, 4);
  assert.throws(() => validateCharacterCombatStats({
    ...character.combat, hitPoints: { current: 31, maximum: 30, temporary: 0 },
  }), RangeError);
});

test("requires character identity fields", () => {
  assert.throws(() => getCharacterDerivedStats({ ...character, name: " " }), RangeError);
  assert.throws(() => getCharacterDerivedStats({ ...character, id: " " }), RangeError);
});
