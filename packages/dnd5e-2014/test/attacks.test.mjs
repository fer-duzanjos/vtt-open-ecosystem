import test from "node:test";
import assert from "node:assert/strict";
import { rollAttackRoll } from "../dist/index.js";

test("attack hits when total equals target AC", () => {
  const result = rollAttackRoll(5, 15, { random: () => 0.49 });
  assert.equal(result.total, 15);
  assert.equal(result.hit, true);
  assert.equal(result.criticalHit, false);
});

test("natural 20 is a critical hit regardless of AC", () => {
  const result = rollAttackRoll(0, 30, { random: () => 0.999 });
  assert.equal(result.hit, true);
  assert.equal(result.criticalHit, true);
});

test("natural 1 always misses", () => {
  const result = rollAttackRoll(100, 1, { random: () => 0 });
  assert.equal(result.hit, false);
  assert.equal(result.criticalMiss, true);
});

test("advantage and disadvantage use the selected d20 for critical outcomes", () => {
  const advantage = rollAttackRoll(0, 30, {
    mode: "advantage",
    random: (() => { const rolls = [0, 0.999]; return () => rolls.shift() ?? 0; })(),
  });
  assert.equal(advantage.criticalHit, true);
  const disadvantage = rollAttackRoll(100, 1, {
    mode: "disadvantage",
    random: (() => { const rolls = [0, 0.999]; return () => rolls.shift() ?? 0; })(),
  });
  assert.equal(disadvantage.criticalMiss, true);
});

test("rejects invalid target AC", () => {
  assert.throws(() => rollAttackRoll(3, -1), RangeError);
});
