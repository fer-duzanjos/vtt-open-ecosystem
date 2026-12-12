import test from "node:test";
import assert from "node:assert/strict";
import { groupInitiative } from "../dist/index.js";

test("groups initiative from highest to lowest and preserves ties", () => {
  assert.deepEqual(groupInitiative([
    { id: "goblin", initiative: 12 },
    { id: "hero", initiative: 18 },
    { id: "ally", initiative: 12 },
  ]), [
    { initiative: 18, combatants: [{ id: "hero", initiative: 18 }] },
    { initiative: 12, combatants: [
      { id: "goblin", initiative: 12 }, { id: "ally", initiative: 12 },
    ] },
  ]);
});

test("uses an explicit tie breaker when supplied", () => {
  const groups = groupInitiative([
    { id: "a", initiative: 10, tieBreaker: 1 },
    { id: "b", initiative: 10, tieBreaker: 3 },
  ]);
  assert.deepEqual(groups[0].combatants.map((entry) => entry.id), ["b", "a"]);
});

test("rejects duplicate ids and invalid initiative values", () => {
  assert.throws(() => groupInitiative([
    { id: "same", initiative: 10 }, { id: "same", initiative: 8 },
  ]), RangeError);
  assert.throws(() => groupInitiative([{ id: "x", initiative: 1.5 }]), RangeError);
});
