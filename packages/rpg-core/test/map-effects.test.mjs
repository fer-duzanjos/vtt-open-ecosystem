import test from "node:test";
import assert from "node:assert/strict";
import {
  createMapEffect,
  updateMapEffectGeometry,
  setMapEffectLifecycle,
  validateGeometry,
} from "../dist/index.js";

const base = {
  id: "effect-1",
  sceneId: "scene-1",
  ownerId: "player-1",
  geometry: { kind: "circle", center: { x: 10, y: 20 }, radius: 5 },
  lifecycle: "active",
  createdAt: 100,
};

test("creates persistent effects with revision one", () => {
  const effect = createMapEffect(base);
  assert.equal(effect.revision, 1);
  assert.equal(effect.lifecycle, "active");
});

test("supports freeform paths, loops, and polygons", () => {
  validateGeometry({ kind: "path", points: [{ x: 0, y: 0 }, { x: 5, y: 8 }, { x: 10, y: 0 }], width: 2 });
  validateGeometry({ kind: "path", points: [{ x: 0, y: 0 }, { x: 5, y: 0 }, { x: 5, y: 5 }, { x: 0, y: 0 }], width: 1, closed: true });
  validateGeometry({ kind: "polygon", points: [{ x: 0, y: 0 }, { x: 5, y: 0 }, { x: 5, y: 5 }], closed: true });
});

test("supports lines, rectangles, and circles", () => {
  validateGeometry({ kind: "line", start: { x: 0, y: 0 }, end: { x: 10, y: 0 }, width: 1 });
  validateGeometry({ kind: "rectangle", origin: { x: 0, y: 0 }, width: 10, height: 5, rotationDegrees: 30 });
  validateGeometry({ kind: "circle", center: { x: 1, y: 1 }, radius: 5 });
});

test("updates geometry with optimistic revision checks", () => {
  const effect = createMapEffect(base);
  const updated = updateMapEffectGeometry(effect, { kind: "circle", center: { x: 20, y: 20 }, radius: 5 }, 1);
  assert.equal(updated.revision, 2);
  assert.throws(() => updateMapEffectGeometry(updated, effect.geometry, 1), /revision conflict/);
});

test("ends an effect and prevents reactivation or editing", () => {
  const effect = createMapEffect(base);
  const ended = setMapEffectLifecycle(effect, "ended", 1);
  assert.equal(ended.lifecycle, "ended");
  assert.throws(() => setMapEffectLifecycle(ended, "active", 2), /cannot be reactivated/);
  assert.throws(() => updateMapEffectGeometry(ended, effect.geometry, 2), /cannot be edited/);
});

test("rejects invalid geometry and expiry", () => {
  assert.throws(() => validateGeometry({ kind: "circle", center: { x: 0, y: 0 }, radius: 0 }), RangeError);
  assert.throws(() => validateGeometry({ kind: "line", start: { x: 0, y: 0 }, end: { x: 0, y: 0 }, width: 1 }), RangeError);
  assert.throws(() => createMapEffect({ ...base, expiresAt: 100 }), RangeError);
});
