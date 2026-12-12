import test from "node:test";
import assert from "node:assert/strict";
import { resolveWildShapeForm } from "../dist/index.js";

const druid = {
  id: "druid-1", name: "Druid",
  classLevels: [{ className: "druid", level: 4 }],
  abilityScores: { strength: 8, dexterity: 14, constitution: 12, intelligence: 10, wisdom: 20, charisma: 13 },
  savingThrowProficiencies: ["intelligence", "wisdom"],
  skillProficiencies: { perception: "proficient", stealth: "expertise" },
};

const wolf = {
  name: "Wolf",
  abilityScores: { strength: 12, dexterity: 15, constitution: 12, intelligence: 3, wisdom: 12, charisma: 6 },
  armorClass: 13, walkingSpeed: 40, hitPoints: 11, proficiencyBonus: 2,
  skillProficiencies: { perception: "proficient", stealth: "proficient" },
  senses: ["Keen Hearing and Smell"], canSpeak: false,
};

test("uses beast physical stats and retains the druid's mental ability scores", () => {
  const form = resolveWildShapeForm(druid, wolf);
  assert.deepEqual(form.abilityScores, {
    strength: 12, dexterity: 15, constitution: 12,
    intelligence: 10, wisdom: 20, charisma: 13,
  });
  assert.equal(form.armorClass, 13);
  assert.equal(form.walkingSpeed, 40);
  assert.equal(form.hitPointsMaximum, 11);
  assert.equal(form.canSpeak, false);
  assert.equal(form.canCastSpells, false);
  assert.deepEqual(form.senses, ["Keen Hearing and Smell"]);
});

test("retains the higher character skill proficiency bonus", () => {
  const form = resolveWildShapeForm(druid, wolf);
  assert.equal(form.skillModifiers.perception, 7);
  assert.equal(form.skillModifiers.stealth, 6);
});

test("uses the higher applicable saving throw proficiency bonus", () => {
  const form = resolveWildShapeForm(druid, {
    ...wolf, proficiencyBonus: 3, savingThrowProficiencies: ["strength"],
  });
  assert.equal(form.savingThrowModifiers.strength, 4);
  assert.equal(form.savingThrowModifiers.wisdom, 8);
});

test("rejects malformed beast profiles", () => {
  assert.throws(() => resolveWildShapeForm(druid, { ...wolf, hitPoints: 0 }), RangeError);
  assert.throws(() => resolveWildShapeForm(druid, { ...wolf, abilityScores: { ...wolf.abilityScores, wisdom: 0 } }), RangeError);
});
