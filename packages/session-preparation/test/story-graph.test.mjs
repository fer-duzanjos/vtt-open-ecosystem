import test from "node:test";
import assert from "node:assert/strict";
import { analyzeStoryRoutes, createPreparationGraph } from "../dist/index.js";

function graphFixture() {
  const preparationId = "prep-story";
  const nodes = [
    ["start", "scene"], ["clue-a", "clue"], ["clue-b", "clue"],
    ["choice", "player-prompt"], ["ending-a", "scene"], ["ending-b", "scene"],
    ["optional", "scene"],
  ].map(([id, type]) => ({
    id, preparationId, createdBy: "gm", type, title: id,
    sourcePassageIds: [], sourceClassification: "gm-authored",
    reviewStatus: "accepted", visibility: "gm-only",
  }));
  const edge = (id, fromNodeId, toNodeId, kind) => ({ id, preparationId, fromNodeId, toNodeId, kind });
  return createPreparationGraph({
    preparation: { id: preparationId, createdBy: "gm", title: "Branching story", status: "draft", sourceIds: [] },
    sources: [], passages: [], nodes,
    edges: [
      edge("e1", "start", "clue-a", "reveals"),
      edge("e2", "start", "clue-b", "reveals"),
      edge("e3", "clue-a", "choice", "leads-to"),
      edge("e4", "choice", "ending-a", "results-in"),
      edge("e5", "choice", "ending-b", "results-in"),
    ],
  });
}

test("returns alternative authored routes through clues and choices", () => {
  const base = graphFixture();
  const graph = createPreparationGraph({
    ...base,
    edges: [...base.edges, { id: "e6", preparationId: "prep-story", fromNodeId: "clue-b", toNodeId: "choice", kind: "leads-to" }],
  });
  const result = analyzeStoryRoutes(graph, ["start"], ["ending-a", "ending-b"]);
  assert.equal(result.routes.length, 4);
  assert.deepEqual(result.unreachableTargetNodeIds, []);
  assert.equal(result.routes.filter((route) => route.targetNodeId === "ending-a").length, 2);
  assert.ok(result.routes.every((route) => route.nodeIds.includes("choice")));
});

test("reports unreachable optional targets without rejecting the graph", () => {
  const result = analyzeStoryRoutes(graphFixture(), ["start"], ["optional"]);
  assert.deepEqual(result.unreachableTargetNodeIds, ["optional"]);
});

test("treats alternative-to as a two-way route", () => {
  const graph = graphFixture();
  const updated = createPreparationGraph({
    ...graph,
    edges: [...graph.edges, {
      id: "alternative", preparationId: "prep-story",
      fromNodeId: "clue-b", toNodeId: "ending-b", kind: "alternative-to",
    }],
  });
  const result = analyzeStoryRoutes(updated, ["start"], ["ending-b"]);
  assert.equal(result.routes.length, 2);
  assert.ok(result.routes.some((route) => route.nodeIds.includes("clue-b")));
});

test("caps route enumeration and validates the cap", () => {
  const result = analyzeStoryRoutes(graphFixture(), ["start"], ["ending-a", "ending-b"], 1);
  assert.equal(result.routes.length, 2);
  assert.throws(() => analyzeStoryRoutes(graphFixture(), ["start"], ["ending-a"], 0), /from 1 to 100/);
});
