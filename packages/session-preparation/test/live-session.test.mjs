import test from "node:test";
import assert from "node:assert/strict";
import { createPreparationGraph } from "../dist/index.js";
import {
  createLiveSessionState, startLiveSession, moveLiveSession,
  completeLiveSessionNode, skipLiveSessionNode, revealLiveSessionNode,
  discoverLiveSessionClue, resolveLiveSession, projectLiveSessionForPlayer,
} from "../dist/live-session.js";

function graph() {
  return createPreparationGraph({
    preparation: { id: "prep", createdBy: "gm", title: "Session", status: "ready", sourceIds: [] },
    sources: [], passages: [],
    nodes: [
      { id: "scene", preparationId: "prep", createdBy: "gm", type: "scene", title: "Opening", sourcePassageIds: [], sourceClassification: "gm-authored", reviewStatus: "accepted", visibility: "player-facing" },
      { id: "clue", preparationId: "prep", createdBy: "gm", type: "clue", title: "Hidden mark", sourcePassageIds: [], sourceClassification: "gm-authored", reviewStatus: "accepted", visibility: "reveal-controlled" },
      { id: "secret", preparationId: "prep", createdBy: "gm", type: "gm-note", title: "Secret", sourcePassageIds: [], sourceClassification: "gm-authored", reviewStatus: "accepted", visibility: "gm-only" },
    ], edges: [],
  });
}
const stamp = "2026-12-12T12:00:00.000Z";
const event = (id) => ({ id, occurredAt: stamp });

test("tracks live navigation, completion, and immutable event history", () => {
  const g = graph();
  const initial = createLiveSessionState(g);
  let state = startLiveSession(g, initial, "scene", 0, event("e1"));
  state = completeLiveSessionNode(g, state, "scene", 1, event("e2"));
  assert.deepEqual(state.completedNodeIds, ["scene"]);
  assert.equal(initial.eventLog.length, 0);
  assert.throws(() => moveLiveSession(g, state, "scene", 2, event("e3")), /completed or skipped/);
});

test("reveals only reveal-controlled nodes and projects them for players", () => {
  const g = graph();
  let state = startLiveSession(g, createLiveSessionState(g), "scene", 0, event("e1"));
  assert.throws(() => revealLiveSessionNode(g, state, "secret", 1, event("e2")), /Only reveal-controlled/);
  state = revealLiveSessionNode(g, state, "clue", 1, event("e2"));
  const projection = projectLiveSessionForPlayer(g, state);
  assert.ok(projection.nodes.some((node) => node.id === "clue"));
  assert.ok(!projection.nodes.some((node) => node.id === "secret"));
});

test("discovering a clue records it and reveals reveal-controlled content", () => {
  const g = graph();
  let state = startLiveSession(g, createLiveSessionState(g), "scene", 0, event("e1"));
  state = discoverLiveSessionClue(g, state, "clue", 1, event("e2"));
  assert.deepEqual(state.discoveredClueIds, ["clue"]);
  assert.deepEqual(state.revealedNodeIds, ["clue"]);
});

test("skips optional material and resolves the session explicitly", () => {
  const g = graph();
  let state = startLiveSession(g, createLiveSessionState(g), "scene", 0, event("e1"));
  state = skipLiveSessionNode(g, state, "secret", 1, event("e2"));
  state = resolveLiveSession(g, state, "completed", "The group reached the epilogue.", 2, event("e3"));
  assert.equal(state.status, "completed");
  assert.equal(state.resolutionReason, "The group reached the epilogue.");
});

test("rejects stale revisions, duplicate events, and cross-preparation state", () => {
  const g = graph();
  const state = startLiveSession(g, createLiveSessionState(g), "scene", 0, event("e1"));
  assert.throws(() => completeLiveSessionNode(g, state, "scene", 0, event("e2")), /revision conflict/);
  assert.throws(() => moveLiveSession(g, state, "scene", 1, event("e1")), /already at this node|unique/);
  const other = createPreparationGraph({
    preparation: { id: "other", createdBy: "gm", title: "Other", status: "draft", sourceIds: [] },
    sources: [], passages: [], nodes: [], edges: [],
  });
  assert.throws(() => projectLiveSessionForPlayer(other, state), /different preparation/);
});
