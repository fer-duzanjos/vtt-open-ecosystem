import test from "node:test";
import assert from "node:assert/strict";
import { getCharacterDerivedStats } from "../dist/index.js";

const character = {
  id: "char-1",
  name: "Test Character",
  level: 4,
  abilityScores: {
    strength: 8,
    dexterity: 14,
    constitution: 12,
    intelligence: 10,
    wisdom: 20,
    charisma: 13,
  },
  savingThrowProficiencies: ["intelligence", "wisdom"],
  skillProficiencies: {
    perception: "proficient",
    stealth: "expertise",
  },
};

test("derives proficiency, ability, saving throw, and selected skill modifiers", () => {
  const stats = getCharacterDerivedStats(character);

  assert.equal(stats.proficiencyBonus, 2);
  assert.deepEqual(stats.abilityModifiers, {
    strength: -1,
    dexterity: 2,
    constitution: 1,
    intelligence: 0,
    wisdom: 5,
    charisma: 1,
  });
  assert.deepEqual(stats.savingThrowModifiers, {
    strength: -1,
    dexterity: 2,
    constitution: 1,
    intelligence: 2,
    wisdom: 7,
    charisma: 1,
  });
  assert.equal(stats.skillModifiers.perception, 7);
  assert.equal(stats.skillModifiers.stealth, 6);
});

test("requires character identity fields", () => {
  assert.throws(() => getCharacterDerivedStats({ ...character, name: " " }), RangeError);
  assert.throws(() => getCharacterDerivedStats({ ...character, id: " " }), RangeError);
});
