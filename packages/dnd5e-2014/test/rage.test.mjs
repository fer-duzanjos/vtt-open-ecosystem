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

test("ends Rage at turn end only when neither trigger occurred, or when unconscious", async () => {
  const { shouldEndRageAtTurnEnd } = await import("../dist/index.js");
  assert.equal(shouldEndRageAtTurnEnd({ unconscious: false, attackedHostileCreatureSincePreviousTurn: false, tookDamageSincePreviousTurn: false }), true);
  assert.equal(shouldEndRageAtTurnEnd({ unconscious: false, attackedHostileCreatureSincePreviousTurn: true, tookDamageSincePreviousTurn: false }), false);
  assert.equal(shouldEndRageAtTurnEnd({ unconscious: false, attackedHostileCreatureSincePreviousTurn: false, tookDamageSincePreviousTurn: true }), false);
  assert.equal(shouldEndRageAtTurnEnd({ unconscious: true, attackedHostileCreatureSincePreviousTurn: true, tookDamageSincePreviousTurn: true }), true);
});

test("applies Rage damage bonus only to melee weapon attacks using Strength", async () => {
  const { getRageDamageBonus } = await import("../dist/index.js");
  assert.equal(getRageDamageBonus({ barbarianLevel: 9, meleeWeaponAttack: true, usedStrength: true }), 3);
  assert.equal(getRageDamageBonus({ barbarianLevel: 9, meleeWeaponAttack: true, usedStrength: false }), 0);
  assert.equal(getRageDamageBonus({ barbarianLevel: 9, meleeWeaponAttack: false, usedStrength: true }), 0);
});

test("exposes Rage benefits and spell restrictions", async () => {
  const { getRageBenefits } = await import("../dist/index.js");
  assert.deepEqual(getRageBenefits(), {
    strengthCheckAndSaveAdvantage: true,
    resistance: ["bludgeoning", "piercing", "slashing"],
    canCastSpells: false,
    canConcentrateOnSpells: false,
  });
});

test("Rage resistances compose with existing physical damage defenses", async () => {
  const { getRageDamageDefenses, adjustDamage } = await import("../dist/index.js");
  const defenses = getRageDamageDefenses(true, ["fire", "slashing"]);
  assert.deepEqual(defenses, ["fire", "slashing", "bludgeoning", "piercing"]);
  assert.equal(adjustDamage(9, "bludgeoning", { resistances: defenses }).afterDefenses, 4);
  assert.deepEqual(getRageDamageDefenses(false, ["fire"]), ["fire"]);
});

test("Rage grants Strength advantage and cancels disadvantage", async () => {
  const { getRageStrengthRollMode } = await import("../dist/index.js");
  assert.equal(getRageStrengthRollMode({ isRaging: true, ability: "strength" }), "advantage");
  assert.equal(getRageStrengthRollMode({ isRaging: true, ability: "strength", existingMode: "disadvantage" }), "normal");
  assert.equal(getRageStrengthRollMode({ isRaging: true, ability: "wisdom", existingMode: "disadvantage" }), "disadvantage");
  assert.equal(getRageStrengthRollMode({ isRaging: false, ability: "strength" }), "normal");
});
