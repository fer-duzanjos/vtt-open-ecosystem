import test from "node:test";
import assert from "node:assert/strict";
import { rollDice } from "../dist/index.js";

test("rolls deterministic dice and returns each result", () => {
  const samples = [0, 0.5, 0.999];
  const roll = rollDice(3, 6, () => samples.shift());

  assert.deepEqual(roll, {
    count: 3,
    sides: 6,
    results: [1, 4, 6],
    total: 11,
  });
});

test("rejects a die with fewer than two sides", () => {
  assert.throws(() => rollDice(1, 1), RangeError);
});

test("rejects invalid dice counts", () => {
  assert.throws(() => rollDice(0, 6), RangeError);
  assert.throws(() => rollDice(1.5, 6), RangeError);
});

test("rejects a random source outside [0, 1)", () => {
  assert.throws(() => rollDice(1, 6, () => 1), RangeError);
  assert.throws(() => rollDice(1, 6, () => -0.1), RangeError);
});
