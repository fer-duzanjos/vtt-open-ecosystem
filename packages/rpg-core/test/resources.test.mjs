import test from "node:test";
import assert from "node:assert/strict";
import {
  createResourceState,
  spendResource,
  recoverResource,
  setResourceMaximum,
} from "../dist/index.js";

const initial = () => createResourceState("character-1", [
  { id: "ki", name: "Ki", current: 5, maximum: 5, recovery: "short-rest" },
  { id: "inspiration", name: "Bardic Inspiration", current: 3, maximum: 3, recovery: "long-rest" },
]);

test("spends a resource and increments revision", () => {
  const state = spendResource(initial(), "ki", 2, 1);
  assert.equal(state.pools[0].current, 3);
  assert.equal(state.revision, 2);
});

test("prevents overspending and stale writes", () => {
  assert.throws(() => spendResource(initial(), "ki", 6, 1), /Insufficient/);
  const changed = spendResource(initial(), "ki", 1, 1);
  assert.throws(() => spendResource(changed, "ki", 1, 1), /revision conflict/);
});

test("recovers only through the configured recovery method", () => {
  const spent = spendResource(initial(), "ki", 3, 1);
  assert.throws(() => recoverResource(spent, "ki", "all", "long-rest", 2), /recovery method/);
  const recovered = recoverResource(spent, "ki", "all", "short-rest", 2);
  assert.equal(recovered.pools[0].current, 5);
});

test("caps recovery and maximum changes", () => {
  const recovered = recoverResource(initial(), "inspiration", 20, "long-rest", 1);
  assert.equal(recovered.pools[1].current, 3);
  const reduced = setResourceMaximum(recovered, "inspiration", 2, 2);
  assert.equal(reduced.pools[1].maximum, 2);
  assert.equal(reduced.pools[1].current, 2);
});

test("rejects invalid pools and spends", () => {
  assert.throws(() => createResourceState("x", [
    { id: "bad", name: "Bad", current: 4, maximum: 2, recovery: "manual" },
  ]), /valid integers/);
  assert.throws(() => spendResource(initial(), "ki", 0, 1), /positive integer/);
});
