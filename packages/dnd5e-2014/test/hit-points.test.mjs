import test from "node:test";
import assert from "node:assert/strict";
import { applyDamage, applyHealing, replaceTemporaryHitPoints } from "../dist/index.js";

test("damage consumes temporary HP before current HP", () => {
  const result = applyDamage({ current: 20, maximum: 25, temporary: 5 }, 8);
  assert.deepEqual(result, {
    hitPoints: { current: 17, maximum: 25, temporary: 0 },
    damageAppliedToTemporary: 5,
    damageAppliedToCurrent: 3,
    excessDamage: 0,
  });
});

test("damage never reduces current HP below zero and reports excess", () => {
  const result = applyDamage({ current: 3, maximum: 20, temporary: 2 }, 9);
  assert.deepEqual(result.hitPoints, { current: 0, maximum: 20, temporary: 0 });
  assert.equal(result.excessDamage, 4);
});

test("healing restores current HP up to maximum and does not alter temporary HP", () => {
  assert.deepEqual(
    applyHealing({ current: 8, maximum: 20, temporary: 4 }, 30),
    { current: 20, maximum: 20, temporary: 4 },
  );
});

test("temporary HP replacement is a choice, never additive", () => {
  assert.equal(replaceTemporaryHitPoints(7, 4, "keep"), 7);
  assert.equal(replaceTemporaryHitPoints(7, 4, "replace"), 4);
});

test("rejects invalid HP and damage values", () => {
  assert.throws(() => applyDamage({ current: -1, maximum: 10, temporary: 0 }, 1), RangeError);
  assert.throws(() => applyDamage({ current: 5, maximum: 10, temporary: 0 }, -1), RangeError);
  assert.throws(() => applyHealing({ current: 5, maximum: 10, temporary: 0 }, -1), RangeError);
});
