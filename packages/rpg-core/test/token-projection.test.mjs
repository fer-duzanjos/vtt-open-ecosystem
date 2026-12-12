import test from "node:test";
import assert from "node:assert/strict";
import { projectCharacterStateToToken, applyTokenLocalDisplayPreferences } from "../dist/index.js";

test("projects character hit points and conditions to the token", () => {
  const projection = projectCharacterStateToToken({
    hitPoints: { current: 0, maximum: 24, temporary: 3 },
    conditions: ["poisoned"],
    activeFormAppearanceId: "wolf-token",
  });
  assert.deepEqual(projection.hpBar, { current: 0, maximum: 24, temporary: 3 });
  assert.equal(projection.isUnconscious, true);
  assert.equal(projection.isDead, false);
  assert.deepEqual(projection.statusMarkers, ["poisoned", "unconscious"]);
  assert.equal(projection.appearanceId, "wolf-token");
});

test("dead state takes precedence over unconscious marker", () => {
  const projection = projectCharacterStateToToken({
    hitPoints: { current: 0, maximum: 24, temporary: 0 }, conditions: ["unconscious", "dead"],
  });
  assert.equal(projection.isDead, true);
  assert.deepEqual(projection.statusMarkers, ["dead"]);
});

test("local display preferences do not mutate shared token mechanics", () => {
  const projection = projectCharacterStateToToken({
    hitPoints: { current: 12, maximum: 24, temporary: 0 }, conditions: ["frightened", "prone"],
  });
  const display = applyTokenLocalDisplayPreferences(projection, {
    showHpBar: false, visibleConditions: ["prone"], showNameplate: false, showToken: true,
  });
  assert.deepEqual(display.display.visibleStatusMarkers, ["prone"]);
  assert.equal(display.display.showHpBar, false);
  assert.deepEqual(projection.statusMarkers, ["frightened", "prone"]);
  assert.equal(display.display.showNameplate, false);
});

test("rejects invalid hit points and untrusted condition names", () => {
  assert.throws(() => projectCharacterStateToToken({
    hitPoints: { current: -1, maximum: 10, temporary: 0 }, conditions: [],
  }), RangeError);
  assert.throws(() => projectCharacterStateToToken({
    hitPoints: { current: 1, maximum: 10, temporary: 0 }, conditions: ["admin"],
  }), RangeError);
});
