import test from "node:test";
import assert from "node:assert/strict";
import { resolveCharacterOptions } from "../dist/index.js";

const character = {
  id: "druid-1", name: "Druid",
  classLevels: [{ className: "druid", level: 4 }],
  abilityScores: { strength: 8, dexterity: 14, constitution: 12, intelligence: 10, wisdom: 20, charisma: 13 },
  savingThrowProficiencies: ["intelligence", "wisdom"],
  skillProficiencies: {},
};

test("does not show a bonus-action category when the character has no acquired option", () => {
  const result = resolveCharacterOptions({
    character,
    options: [{ id: "wild-shape", name: "Wild Shape", actionCost: "bonus-action", classRequirement: { className: "druid", minimumLevel: 2 } }],
    acquiredOptionIds: [],
  });
  assert.equal(result.availableByActionCost["bonus-action"], undefined);
  assert.equal(result.options[0].status, "not-unlocked");
});

test("shows an acquired option only when its class level requirement is met", () => {
  const result = resolveCharacterOptions({
    character,
    options: [{ id: "wild-shape", name: "Wild Shape", actionCost: "bonus-action", classRequirement: { className: "druid", minimumLevel: 2 } }],
    acquiredOptionIds: ["wild-shape"],
  });
  assert.equal(result.availableByActionCost["bonus-action"].length, 1);
});

test("keeps later-level options out of current suggestions", () => {
  const result = resolveCharacterOptions({
    character,
    options: [{ id: "future", name: "Future feature", actionCost: "bonus-action", classRequirement: { className: "druid", minimumLevel: 5 } }],
    acquiredOptionIds: ["future"],
  });
  assert.equal(result.availableNow.length, 0);
  assert.equal(result.options[0].status, "not-unlocked");
});

test("distinguishes acquired but depleted options from unlearned options", () => {
  const result = resolveCharacterOptions({
    character,
    options: [{ id: "limited", name: "Limited feature", actionCost: "bonus-action", resourcePoolId: "uses" }],
    acquiredOptionIds: ["limited"],
    availableResourcePools: { uses: 0 },
  });
  assert.equal(result.options[0].status, "resource-depleted");
  assert.equal(result.availableByActionCost["bonus-action"], undefined);
});

test("distinguishes temporary restrictions from missing acquisition", () => {
  const result = resolveCharacterOptions({
    character,
    options: [{ id: "reaction", name: "Reaction option", actionCost: "reaction" }],
    acquiredOptionIds: ["reaction"],
    unavailableOptionIds: ["reaction"],
  });
  assert.equal(result.options[0].status, "temporarily-unavailable");
  assert.equal(result.availableNow.length, 0);
});
