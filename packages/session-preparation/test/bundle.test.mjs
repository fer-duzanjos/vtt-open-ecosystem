import test from "node:test";
import assert from "node:assert/strict";
import { createPreparationGraph } from "../dist/index.js";
import { createSessionPreparationBundle } from "../dist/bundle.js";
import { createEncounterPlan } from "../dist/encounters.js";

function graph() {
  return createPreparationGraph({
    preparation: { id: "prep-1", createdBy: "gm", title: "Session", status: "draft", sourceIds: [] },
    sources: [], passages: [],
    nodes: [
      { id: "enc-node", preparationId: "prep-1", createdBy: "gm", type: "encounter", title: "Ritual chamber", sourcePassageIds: [], sourceClassification: "gm-authored", reviewStatus: "accepted", visibility: "gm-only" },
      { id: "npc-1", preparationId: "prep-1", createdBy: "gm", type: "npc", title: "Shaman", sourcePassageIds: [], sourceClassification: "gm-authored", reviewStatus: "accepted", visibility: "gm-only" },
      { id: "clue-1", preparationId: "prep-1", createdBy: "gm", type: "clue", title: "Orb pattern", sourcePassageIds: [], sourceClassification: "gm-authored", reviewStatus: "accepted", visibility: "gm-only" },
    ],
    edges: [
      { id: "enc-npc", preparationId: "prep-1", fromNodeId: "enc-node", toNodeId: "npc-1", kind: "involves" },
      { id: "enc-clue", preparationId: "prep-1", fromNodeId: "enc-node", toNodeId: "clue-1", kind: "supports-clue" },
    ],
  });
}
function encounter() {
  return createEncounterPlan({
    id: "enc-1", preparationId: "prep-1", preparationNodeId: "enc-node",
    title: "Ritual chamber", status: "draft",
    combatants: [{ id: "shaman", label: "Shaman", role: "hostile", sourceNodeId: "npc-1" }],
    objectives: [], triggers: [], phases: [], environmentEvents: [],
  });
}

test("links encounter plans to an outline node and reuses NPC/clue nodes", () => {
  const bundle = createSessionPreparationBundle(graph(), [encounter()]);
  assert.equal(bundle.encounters[0].preparationNodeId, "enc-node");
  assert.equal(bundle.graph.edges.length, 2);
});

test("rejects encounter plans linked to missing or non-encounter nodes", () => {
  const input = encounter();
  assert.throws(() => createSessionPreparationBundle(graph(), [{ ...input, preparationNodeId: "npc-1" }]), /type encounter/);
  assert.throws(() => createSessionPreparationBundle(graph(), [{ ...input, preparationNodeId: "missing" }]), /type encounter/);
});

test("rejects cross-preparation and unlinked combatant references", () => {
  const input = encounter();
  assert.throws(() => createSessionPreparationBundle(graph(), [{ ...input, preparationId: "other" }]), /different preparation/);
  assert.throws(() => createSessionPreparationBundle(graph(), [{ ...input, combatants: [{ ...input.combatants[0], sourceNodeId: "missing" }] }]), /outside this preparation/);
});

test("requires each encounter plan to have a unique linked node", () => {
  const input = encounter();
  assert.throws(() => createSessionPreparationBundle(graph(), [{ ...input, preparationNodeId: undefined }]), /must link/);
});
