import test from "node:test";
import assert from "node:assert/strict";
import { getRageProgression, canEnterRage } from "../dist/index.js";

test("uses the 2014 Rage progression", () => {
  assert.deepEqual(getRageProgression(1), {
    usesPerLongRest: 2, damageBonus: 2, durationSeconds: 60,
    activationAction: "bonus-action", endsWhenUnconscious: true, requiresNoHeavyArmor: true,
  });
  assert.equal(getRageProgression(3).usesPerLongRest, 3);
  assert.equal(getRageProgression(6).usesPerLongRest, 4);
  assert.equal(getRageProgression(9).damageBonus, 3);
  assert.equal(getRageProgression(16).damageBonus, 4);
  assert.equal(getRageProgression(20).usesPerLongRest, "unlimited");
});

test("requires an available use and no heavy armor", () => {
  assert.equal(canEnterRage({ barbarianLevel: 1, wearingHeavyArmor: false, remainingUses: 1 }), true);
  assert.equal(canEnterRage({ barbarianLevel: 1, wearingHeavyArmor: true, remainingUses: 1 }), false);
  assert.equal(canEnterRage({ barbarianLevel: 1, wearingHeavyArmor: false, remainingUses: 0 }), false);
  assert.equal(canEnterRage({ barbarianLevel: 20, wearingHeavyArmor: false, remainingUses: 0 }), true);
});

test("rejects invalid levels and use counts", () => {
  assert.throws(() => getRageProgression(0), RangeError);
  assert.throws(() => canEnterRage({ barbarianLevel: 2, wearingHeavyArmor: false, remainingUses: -1 }), RangeError);
});
