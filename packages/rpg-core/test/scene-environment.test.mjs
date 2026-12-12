import test from "node:test";
import assert from "node:assert/strict";
import {
  createSceneEnvironment,
  addEnvironmentLayer,
  updateEnvironmentLayer,
  removeEnvironmentLayer,
} from "../dist/index.js";

const rain = {
  id: "rain-1", kind: "rain", intensity: 0.6, speed: 1.2,
  directionDegrees: 15, opacity: 0.8, enabled: true, seed: 42,
};

test("creates a scene and adds synchronized environment layers", () => {
  let state = createSceneEnvironment("scene-1");
  state = addEnvironmentLayer(state, rain, 1);
  assert.equal(state.layers.length, 1);
  assert.equal(state.revision, 2);
});

test("supports layering fog and rain independently", () => {
  let state = createSceneEnvironment("scene-1");
  state = addEnvironmentLayer(state, rain, 1);
  state = addEnvironmentLayer(state, { ...rain, id: "fog-1", kind: "fog", intensity: 0.3 }, 2);
  assert.deepEqual(state.layers.map((layer) => layer.kind), ["rain", "fog"]);
});

test("updates intensity and can pause a layer without deleting it", () => {
  let state = addEnvironmentLayer(createSceneEnvironment("scene-1"), rain, 1);
  state = updateEnvironmentLayer(state, "rain-1", { intensity: 0.9, enabled: false }, 2);
  assert.equal(state.layers[0].intensity, 0.9);
  assert.equal(state.layers[0].enabled, false);
});

test("removes a layer and rejects stale revisions", () => {
  let state = addEnvironmentLayer(createSceneEnvironment("scene-1"), rain, 1);
  state = removeEnvironmentLayer(state, "rain-1", 2);
  assert.equal(state.layers.length, 0);
  assert.throws(() => addEnvironmentLayer(state, rain, 2), /revision conflict/);
});

test("rejects invalid visual parameters", () => {
  assert.throws(() => addEnvironmentLayer(createSceneEnvironment("scene-1"), { ...rain, intensity: 2 }, 1), RangeError);
});
