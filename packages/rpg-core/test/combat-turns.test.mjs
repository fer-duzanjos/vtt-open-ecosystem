import test from "node:test";
import assert from "node:assert/strict";
import { startCombat, advanceCombatTurn, setCombatantTurnEligibility } from "../dist/index.js";

test("starts round one at the first combatant and advances turns", () => {
  const state = startCombat(["a", "b", "c"]);
  assert.deepEqual(state, {
    round: 1,
    activeIndex: 0,
    order: [
      { combatantId: "a", canTakeTurns: true },
      { combatantId: "b", canTakeTurns: true },
      { combatantId: "c", canTakeTurns: true },
    ],
  });
  assert.equal(advanceCombatTurn(state).activeIndex, 1);
});

test("increments the round after the last eligible combatant", () => {
  let state = startCombat(["a", "b"]);
  state = advanceCombatTurn(state);
  state = advanceCombatTurn(state);
  assert.deepEqual({ round: state.round, activeIndex: state.activeIndex }, { round: 2, activeIndex: 0 });
});

test("skips combatants marked ineligible to take turns", () => {
  let state = startCombat(["a", "b", "c"]);
  state = setCombatantTurnEligibility(state, "b", false);
  assert.equal(advanceCombatTurn(state).activeIndex, 2);
});

test("removing active combatant eligibility advances immediately", () => {
  const state = startCombat(["a", "b", "c"]);
  assert.equal(setCombatantTurnEligibility(state, "a", false).activeIndex, 1);
});

test("rejects empty and duplicate combatant lists", () => {
  assert.throws(() => startCombat([]), RangeError);
  assert.throws(() => startCombat(["a", "a"]), RangeError);
});
