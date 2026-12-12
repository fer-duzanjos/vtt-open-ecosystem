import test from "node:test";
import assert from "node:assert/strict";
import { getWildShapeLimits, canUseWildShapeForm, applyWildShapeDamage, revertWildShape } from "../dist/index.js";

test("uses the 2014 Wild Shape level thresholds", () => {
  assert.deepEqual(getWildShapeLimits(2), {
    maximumChallengeRating: 0.25, canFly: false, canSwim: false,
    maximumDurationHours: 1, usesPerRest: 2,
  });
  assert.equal(getWildShapeLimits(4).maximumChallengeRating, 0.5);
  assert.equal(getWildShapeLimits(4).canSwim, true);
  assert.equal(getWildShapeLimits(4).canFly, false);
  assert.equal(getWildShapeLimits(8).maximumChallengeRating, 1);
  assert.equal(getWildShapeLimits(8).canFly, true);
});

test("validates beast CR and movement restrictions", () => {
  assert.equal(canUseWildShapeForm(2, { challengeRating: 0.25, hasFlyingSpeed: false, hasSwimmingSpeed: false }), true);
  assert.equal(canUseWildShapeForm(2, { challengeRating: 0.25, hasFlyingSpeed: false, hasSwimmingSpeed: true }), false);
  assert.equal(canUseWildShapeForm(4, { challengeRating: 0.5, hasFlyingSpeed: true, hasSwimmingSpeed: false }), false);
  assert.equal(canUseWildShapeForm(8, { challengeRating: 1, hasFlyingSpeed: true, hasSwimmingSpeed: true }), true);
  assert.equal(canUseWildShapeForm(8, { challengeRating: 2, hasFlyingSpeed: false, hasSwimmingSpeed: false }), false);
});

test("reverts voluntarily to the original hit points", () => {
  const state = { originalHitPoints: 22, beastCurrentHitPoints: 8, beastMaximumHitPoints: 11, active: true };
  assert.deepEqual(revertWildShape(state), { active: false, originalHitPoints: 22, beastCurrentHitPoints: 8, beastMaximumHitPoints: 11 });
});

test("carries excess damage into original form when beast form reaches zero", () => {
  const state = { originalHitPoints: 12, beastCurrentHitPoints: 4, beastMaximumHitPoints: 11, active: true };
  assert.deepEqual(applyWildShapeDamage(state, 7), {
    state: { active: false, originalHitPoints: 9, beastCurrentHitPoints: 0, beastMaximumHitPoints: 11 },
    damageToBeast: 4, excessDamage: 3, reverted: true, unconscious: false,
  });
});

test("does not revert while beast form remains above zero", () => {
  const state = { originalHitPoints: 12, beastCurrentHitPoints: 8, beastMaximumHitPoints: 11, active: true };
  const result = applyWildShapeDamage(state, 3);
  assert.equal(result.reverted, false);
  assert.equal(result.state.beastCurrentHitPoints, 5);
  assert.equal(result.state.originalHitPoints, 12);
});

test("marks the original form unconscious when excess damage reduces it to zero", () => {
  const state = { originalHitPoints: 2, beastCurrentHitPoints: 1, beastMaximumHitPoints: 11, active: true };
  const result = applyWildShapeDamage(state, 5);
  assert.equal(result.state.originalHitPoints, -2);
  assert.equal(result.unconscious, true);
});

test("rejects invalid druid levels, beast challenge ratings, and damage", () => {
  assert.throws(() => getWildShapeLimits(1), RangeError);
  assert.throws(() => canUseWildShapeForm(2, { challengeRating: -1, hasFlyingSpeed: false, hasSwimmingSpeed: false }), RangeError);
  assert.throws(() => applyWildShapeDamage({ originalHitPoints: 10, beastCurrentHitPoints: 5, beastMaximumHitPoints: 10, active: true }, -1), RangeError);
});

test("rejects an active Wild Shape form with zero hit points", () => {
  assert.throws(() => revertWildShape({
    originalHitPoints: 12,
    beastCurrentHitPoints: 0,
    beastMaximumHitPoints: 11,
    active: true,
  }), /active Wild Shape form must have at least 1 hit point/);
});
