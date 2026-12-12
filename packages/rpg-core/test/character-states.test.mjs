import test from "node:test";
import assert from "node:assert/strict";
import {
  createCharacterStateCollection,
  activateCharacterState,
  deactivateCharacterState,
  getCharacterStateView,
} from "../dist/index.js";

const baseStats = { strength: 10, dexterity: 14, speed: 30, armorClass: 15 };
const profiles = [
  { id: "wolf", name: "Wolf", kind: "form", sourceFeatureId: "wild-shape", statOverrides: { strength: 12, speed: 40, armorClass: 13 }, tokenAppearanceId: "wolf-token" },
  { id: "rage", name: "Rage", kind: "mode", sourceFeatureId: "rage-feature", statOverrides: {}, duration: { unit: "rounds", value: 10 } },
  { id: "bless", name: "Blessed", kind: "mode", sourceFeatureId: "bless-spell", statOverrides: { dexterity: 16 } },
];

test("activates an alternate form on the same character record", () => {
  let state = createCharacterStateCollection("character-1", baseStats, profiles);
  state = activateCharacterState(state, "wolf", 100, 1);
  const view = getCharacterStateView(state);
  assert.equal(view.stats.strength, 12);
  assert.equal(view.stats.speed, 40);
  assert.deepEqual(view.tokenAppearanceIds, ["wolf-token"]);
});

test("activating another form replaces the active form but keeps modes", () => {
  let state = createCharacterStateCollection("character-1", baseStats, profiles);
  state = activateCharacterState(state, "rage", 100, 1);
  state = activateCharacterState(state, "wolf", 110, 2);
  const view = getCharacterStateView(state);
  assert.deepEqual(view.activeProfileIds, ["rage", "wolf"]);
  assert.equal(view.stats.strength, 12);
});

test("independent modes can coexist", () => {
  let state = createCharacterStateCollection("character-1", baseStats, profiles);
  state = activateCharacterState(state, "rage", 100, 1);
  state = activateCharacterState(state, "bless", 110, 2);
  const view = getCharacterStateView(state);
  assert.equal(view.stats.strength, 10);
  assert.equal(view.stats.dexterity, 16);
});

test("deactivating one mode preserves the other active states", () => {
  let state = createCharacterStateCollection("character-1", baseStats, profiles);
  state = activateCharacterState(state, "rage", 100, 1);
  state = activateCharacterState(state, "bless", 110, 2);
  state = deactivateCharacterState(state, "rage", 3);
  const view = getCharacterStateView(state);
  assert.deepEqual(view.activeProfileIds, ["bless"]);
  assert.equal(view.stats.strength, 10);
  assert.equal(view.stats.dexterity, 16);
});

test("rejects stale revisions and duplicate activation", () => {
  let state = createCharacterStateCollection("character-1", baseStats, profiles);
  state = activateCharacterState(state, "rage", 100, 1);
  assert.throws(() => activateCharacterState(state, "rage", 110, 1), /revision conflict/);
  assert.throws(() => activateCharacterState(state, "rage", 110, 2), /already active/);
});

test("rejects ambiguous stat overrides from simultaneously active states", () => {
  const overlapping = [
    ...profiles,
    { id: "might", name: "Might", kind: "mode", sourceFeatureId: "test", statOverrides: { dexterity: 18 } },
  ];
  let state = createCharacterStateCollection("character-1", baseStats, overlapping);
  state = activateCharacterState(state, "bless", 100, 1);
  state = activateCharacterState(state, "might", 110, 2);
  assert.throws(() => getCharacterStateView(state), /Conflicting active character states/);
});

test("rejects prototype-related keys in imported stat overrides", () => {
  const unsafeOverrides = JSON.parse('{"__proto__":{"polluted":true}}');
  const unsafeProfiles = [
    { id: "unsafe", name: "Unsafe", kind: "mode", sourceFeatureId: "imported", statOverrides: unsafeOverrides },
  ];
  assert.throws(
    () => createCharacterStateCollection("character-1", baseStats, unsafeProfiles),
    /forbidden stat key/,
  );
  assert.equal({}.polluted, undefined);
});

test("rejects invalid state kinds from untrusted imported data", () => {
  const invalidProfiles = [
    { id: "unsafe", name: "Unsafe", kind: "admin", sourceFeatureId: "imported", statOverrides: {} },
  ];
  assert.throws(
    () => createCharacterStateCollection("character-1", baseStats, invalidProfiles),
    /kind is invalid/,
  );
});

test("rejects non-numeric or non-finite imported stat overrides", () => {
  const invalidProfiles = [
    { id: "unsafe", name: "Unsafe", kind: "mode", sourceFeatureId: "imported", statOverrides: { strength: "high" } },
    { id: "nan", name: "NaN", kind: "mode", sourceFeatureId: "imported", statOverrides: { strength: Number.NaN } },
  ];
  for (const profile of invalidProfiles) {
    assert.throws(() => createCharacterStateCollection("character-1", baseStats, [profile]), /finite numeric values/);
  }
});

test("rejects arrays as imported stat override objects", () => {
  const invalidProfiles = [
    { id: "unsafe", name: "Unsafe", kind: "mode", sourceFeatureId: "imported", statOverrides: [] },
  ];
  assert.throws(() => createCharacterStateCollection("character-1", baseStats, invalidProfiles), /plain object/);
});
