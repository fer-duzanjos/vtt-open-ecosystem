import test from "node:test";
import assert from "node:assert/strict";
import { createPreparationGraph } from "../dist/index.js";
import { createAssetSuggestion, setAssetSuggestionStatus } from "../dist/assets.js";

function graph() {
  return createPreparationGraph({
    preparation: { id: "prep", createdBy: "gm", title: "Session", status: "draft", sourceIds: [] },
    sources: [], passages: [],
    nodes: [{ id: "scene", preparationId: "prep", createdBy: "gm", type: "scene", title: "Shrine", sourcePassageIds: [], sourceClassification: "gm-authored", reviewStatus: "accepted", visibility: "gm-only" }],
    edges: [],
  });
}
const suggestion = {
  id: "asset-1", preparationId: "prep", purpose: "tactical-map",
  title: "Shrine battle map", createdBy: "gm", status: "suggested",
  visibility: "gm-only", nodeIds: ["scene"], sourcePassageIds: [],
  brief: "Top-down room, north entrance, central altar, two side passages.",
  constraints: ["No labels", "Grid optional"],
};

test("validates and copies asset suggestion references", () => {
  const input = { ...suggestion, constraints: [...suggestion.constraints] };
  const result = createAssetSuggestion(graph(), input);
  input.constraints.push("mutated");
  assert.deepEqual(result.constraints, ["No labels", "Grid optional"]);
});

test("tactical maps require a spatial brief and valid node references", () => {
  assert.throws(() => createAssetSuggestion(graph(), { ...suggestion, brief: " " }), /spatial brief/);
  assert.throws(() => createAssetSuggestion(graph(), { ...suggestion, nodeIds: ["missing"] }), /outside this preparation/);
});

test("approval does not change visibility or publish state", () => {
  const approved = setAssetSuggestionStatus(graph(), suggestion, "approved");
  assert.equal(approved.status, "approved");
  assert.equal(approved.visibility, "gm-only");
  assert.equal("published" in approved, false);
});
