import test from "node:test";
import assert from "node:assert/strict";
import { adjustDamage } from "../dist/index.js";

test("resistance halves damage, rounding down", () => {
  assert.equal(adjustDamage(7, "fire", { resistances: ["fire"] }).afterDefenses, 3);
});

test("vulnerability doubles damage", () => {
  assert.equal(adjustDamage(7, "cold", { vulnerabilities: ["cold"] }).afterDefenses, 14);
});

test("immunity reduces damage to zero", () => {
  assert.equal(adjustDamage(7, "poison", { immunities: ["poison"] }).afterDefenses, 0);
});

test("resistance and vulnerability cancel", () => {
  const result = adjustDamage(7, "slashing", {
    resistances: ["slashing"], vulnerabilities: ["slashing"],
  });
  assert.equal(result.afterDefenses, 7);
  assert.equal(result.outcome, "resistance-vulnerability-cancel");
});

test("immunity takes precedence and invalid damage is rejected", () => {
  assert.equal(adjustDamage(7, "fire", {
    immunities: ["fire"], vulnerabilities: ["fire"],
  }).afterDefenses, 0);
  assert.throws(() => adjustDamage(-1, "fire"), RangeError);
});
