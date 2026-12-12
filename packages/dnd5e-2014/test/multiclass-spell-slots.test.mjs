import test from "node:test";
import assert from "node:assert/strict";
import { getMulticlassSpellSlotProgression } from "../dist/index.js";

test("uses full caster levels for a single full caster", () => {
  const result = getMulticlassSpellSlotProgression([{ className: "wizard", classLevel: 5, progression: "full" }]);
  assert.equal(result.effectiveCasterLevel, 5);
  assert.deepEqual(result.slotsByLevel, [4, 3, 2]);
});

test("rounds half-caster levels down for multiclass slot calculation", () => {
  const result = getMulticlassSpellSlotProgression([
    { className: "wizard", classLevel: 3, progression: "full" },
    { className: "paladin", classLevel: 3, progression: "half" },
  ]);
  assert.equal(result.effectiveCasterLevel, 4);
  assert.deepEqual(result.slotsByLevel, [4, 3]);
});

test("adds third-caster progression only when the subclass feature is present", () => {
  const without = getMulticlassSpellSlotProgression([{ className: "fighter", classLevel: 9, progression: "third" }]);
  const withFeature = getMulticlassSpellSlotProgression([{ className: "fighter", classLevel: 9, progression: "third", hasThirdCasterFeature: true }]);
  assert.equal(without.effectiveCasterLevel, 0);
  assert.equal(withFeature.effectiveCasterLevel, 3);
  assert.deepEqual(withFeature.slotsByLevel, [4, 2]);
});

test("does not add Pact Magic levels to the ordinary multiclass slot table", () => {
  const result = getMulticlassSpellSlotProgression([
    { className: "wizard", classLevel: 3, progression: "full" },
    { className: "warlock", classLevel: 5, progression: "none" },
  ]);
  assert.equal(result.effectiveCasterLevel, 3);
  assert.deepEqual(result.slotsByLevel, [4, 2]);
});

test("returns no ordinary slots for non-caster classes", () => {
  const result = getMulticlassSpellSlotProgression([{ className: "barbarian", classLevel: 5, progression: "none" }]);
  assert.equal(result.effectiveCasterLevel, 0);
  assert.deepEqual(result.slotsByLevel, []);
});

test("rejects duplicate classes and invalid levels", () => {
  assert.throws(() => getMulticlassSpellSlotProgression([
    { className: "wizard", classLevel: 1, progression: "full" },
    { className: "wizard", classLevel: 2, progression: "full" },
  ]));
  assert.throws(() => getMulticlassSpellSlotProgression([{ className: "wizard", classLevel: 0, progression: "full" }]));
});

test("supports the artificer's rounded-up multiclass contribution", () => {
  const result = getMulticlassSpellSlotProgression([
    { className: "artificer", classLevel: 1, progression: "half-rounded-up" },
  ]);
  assert.equal(result.effectiveCasterLevel, 1);
  assert.deepEqual(result.slotsByLevel, [2]);
});

test("rejects a multiclass effective caster level above 20 instead of silently clamping", () => {
  assert.throws(() => getMulticlassSpellSlotProgression([
    { className: "wizard", classLevel: 20, progression: "full" },
    { className: "cleric", classLevel: 1, progression: "full" },
  ]));
});
