import test from "node:test";
import assert from "node:assert/strict";
import {
  createPreparationGraph,
  projectPreparationGraph,
  setPreparationNodeReviewStatus,
} from "../dist/index.js";

function fixture() {
  return {
    preparation: { id: "prep-1", createdBy: "gm-1", title: "The Sunken Shrine", status: "draft", sourceIds: ["src-1"] },
    sources: [{ id: "src-1", preparationId: "prep-1", createdBy: "gm-1", kind: "document", displayName: "Adventure notes", contentFingerprint: "sha256:abc", status: "active", version: 1 }],
    passages: [{ id: "pass-1", preparationId: "prep-1", sourceId: "src-1", sourceVersion: 1, locator: { kind: "page-paragraph", page: 2, paragraph: 3 }, excerpt: "The shrine is flooded." }],
    nodes: [
      { id: "scene-1", preparationId: "prep-1", createdBy: "gm-1", type: "scene", title: "Flooded entrance", sourcePassageIds: ["pass-1"], sourceClassification: "source-explicit", reviewStatus: "accepted", visibility: "player-facing" },
      { id: "secret-1", preparationId: "prep-1", createdBy: "gm-1", type: "gm-note", title: "Hidden passage", sourcePassageIds: ["pass-1"], sourceClassification: "source-normalized", reviewStatus: "suggested", visibility: "gm-only" },
      { id: "secret-child", preparationId: "prep-1", createdBy: "gm-1", type: "beat", title: "Hidden detail", parentId: "secret-1", sourcePassageIds: ["pass-1"], sourceClassification: "source-normalized", reviewStatus: "suggested", visibility: "player-facing" },
      { id: "reveal-1", preparationId: "prep-1", createdBy: "gm-1", type: "clue", title: "Carved symbol", sourcePassageIds: ["pass-1"], sourceClassification: "source-explicit", reviewStatus: "suggested", visibility: "reveal-controlled" },
      { id: "pc-1", preparationId: "prep-1", createdBy: "gm-1", type: "npc", title: "Character secret", sourcePassageIds: ["pass-1"], sourceClassification: "inferred", reviewStatus: "suggested", visibility: "character-specific", visibleToCharacterIds: ["char-1"] },
      { id: "beat-1", preparationId: "prep-1", createdBy: "gm-1", type: "beat", title: "Enter the shrine", parentId: "scene-1", sourcePassageIds: ["pass-1"], sourceClassification: "source-normalized", reviewStatus: "accepted", visibility: "player-facing" },
    ],
    edges: [
      { id: "edge-public", preparationId: "prep-1", fromNodeId: "scene-1", toNodeId: "beat-1", kind: "precedes" },
      { id: "edge-secret", preparationId: "prep-1", fromNodeId: "scene-1", toNodeId: "secret-1", kind: "reveals" },
    ],
  };
}

test("creates a valid source-aware preparation graph", () => {
  const graph = createPreparationGraph(fixture());
  assert.equal(graph.nodes.length, 6);
  assert.equal(graph.sources[0].version, 1);
});

test("rejects source-derived nodes without passage traceability", () => {
  const input = fixture();
  input.nodes[0].sourcePassageIds = [];
  assert.throws(() => createPreparationGraph(input), /require at least one source passage/);
});

test("rejects cross-source references and requires explicit stale markers for older passages", () => {
  const input = fixture();
  input.passages[0].sourceId = "other-source";
  assert.throws(() => createPreparationGraph(input), /must reference a source/);
  const stale = fixture();
  stale.sources[0].version = 2;
  stale.passages[0].sourceVersion = 1;
  assert.throws(() => createPreparationGraph(stale), /explicitly marked stale/);
  stale.passages[0].stale = true;
  assert.equal(createPreparationGraph(stale).passages[0].stale, true);
  const future = fixture();
  future.passages[0].sourceVersion = 2;
  assert.throws(() => createPreparationGraph(future), /future or incorrectly stale/);
});

test("rejects parent cycles and invalid edge endpoints", () => {
  const cycle = fixture();
  cycle.nodes[0].parentId = "beat-1";
  assert.throws(() => createPreparationGraph(cycle), /cannot contain cycles/);
  const edge = fixture();
  edge.edges[0].toNodeId = "missing";
  assert.throws(() => createPreparationGraph(edge), /endpoints must exist/);
});

test("player projection excludes GM-only and unrevealed content without leaking edges", () => {
  const graph = createPreparationGraph(fixture());
  const projected = projectPreparationGraph(graph, { role: "player" });
  assert.deepEqual(projected.nodes.map((node) => node.id).sort(), ["beat-1", "scene-1"]);
  assert.ok(!projected.nodes.some((node) => node.id === "secret-child"));
  assert.deepEqual(projected.edges.map((edge) => edge.id), ["edge-public"]);
  assert.equal("sources" in projected, false);
  assert.equal("passages" in projected, false);
  assert.equal("sourcePassageIds" in projected.nodes[0], false);
  assert.equal("sourceClassification" in projected.nodes[0], false);
  const revealed = projectPreparationGraph(graph, { role: "player", revealedNodeIds: ["reveal-1"] });
  assert.ok(revealed.nodes.some((node) => node.id === "reveal-1"));
});

test("character-specific content is visible only to the matching character", () => {
  const graph = createPreparationGraph(fixture());
  const own = projectPreparationGraph(graph, { role: "player", characterId: "char-1" });
  const other = projectPreparationGraph(graph, { role: "player", characterId: "char-2" });
  assert.ok(own.nodes.some((node) => node.id === "pc-1"));
  assert.ok(!other.nodes.some((node) => node.id === "pc-1"));
});

test("review status changes return a validated new graph", () => {
  const graph = createPreparationGraph(fixture());
  const updated = setPreparationNodeReviewStatus(graph, "secret-1", "rejected");
  assert.equal(updated.nodes.find((node) => node.id === "secret-1").reviewStatus, "rejected");
  assert.equal(graph.nodes.find((node) => node.id === "secret-1").reviewStatus, "suggested");
  assert.throws(() => setPreparationNodeReviewStatus(graph, "missing", "accepted"), /not found/);
});

test("copies caller-owned collections to prevent external mutation", () => {
  const input = fixture();
  const graph = createPreparationGraph(input);
  input.preparation.sourceIds.push("injected");
  input.nodes[0].sourcePassageIds.push("injected");
  assert.deepEqual(graph.preparation.sourceIds, ["src-1"]);
  assert.deepEqual(graph.nodes[0].sourcePassageIds, ["pass-1"]);
});
