import test from "node:test";
import assert from "node:assert/strict";
import { resolveDeathSavingThrow, recordDamageWhileDying } from "../dist/index.js";

const dying = { successes: 0, failures: 0, state: "dying" };

test("death save 10 or higher records a success and three successes stabilize", () => {
  const one = resolveDeathSavingThrow(dying, 10);
  assert.equal(one.state.successes, 1);
  const three = resolveDeathSavingThrow({ successes: 2, failures: 0, state: "dying" }, 19);
  assert.equal(three.state.state, "stable");
});

test("death save 1 records two failures and three failures mean death", () => {
  const one = resolveDeathSavingThrow(dying, 1);
  assert.equal(one.state.failures, 2);
  const three = resolveDeathSavingThrow({ successes: 0, failures: 2, state: "dying" }, 8);
  assert.equal(three.state.state, "dead");
});

test("natural 20 restores one hit point and resets death save counters", () => {
  assert.deepEqual(resolveDeathSavingThrow(
    { successes: 1, failures: 2, state: "dying" }, 20,
  ), {
    state: { successes: 0, failures: 0, state: "conscious" },
    outcome: "critical-success",
    regainedHitPoints: 1,
  });
});

test("damage while dying causes one failure or two for a critical hit", () => {
  assert.equal(recordDamageWhileDying(dying, false).failures, 1);
  assert.equal(recordDamageWhileDying(dying, true).failures, 2);
  assert.equal(recordDamageWhileDying(
    { successes: 0, failures: 1, state: "dying" }, true,
  ).state, "dead");
});

test("rejects death saves outside dying state and invalid rolls", () => {
  assert.throws(() => resolveDeathSavingThrow(
    { successes: 3, failures: 0, state: "stable" }, 10,
  ), RangeError);
  assert.throws(() => resolveDeathSavingThrow(dying, 21), RangeError);
});
