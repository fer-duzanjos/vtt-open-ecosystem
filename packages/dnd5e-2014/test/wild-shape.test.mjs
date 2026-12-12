import test from "node:test";
import assert from "node:assert/strict";
import { getWildShapeLimits, canUseWildShapeForm } from "../dist/index.js";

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

test("rejects invalid druid levels and beast challenge ratings", () => {
  assert.throws(() => getWildShapeLimits(1), RangeError);
  assert.throws(() => canUseWildShapeForm(2, { challengeRating: -1, hasFlyingSpeed: false, hasSwimmingSpeed: false }), RangeError);
});
