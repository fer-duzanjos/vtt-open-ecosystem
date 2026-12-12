import test from "node:test";
import assert from "node:assert/strict";
import { createWorldGraph, getVisibleWorldGraph, appendWorldTimelineEvent, getWorldTimeline, endWorldRelationship } from "../dist/index.js";

const entities = [
  { id: "city", worldId: "world-1", createdBy: "gm", kind: "location", name: "Veymora", visibility: "public" },
  { id: "clan", worldId: "world-1", createdBy: "gm", kind: "organization", name: "Night Clan", visibility: "gm-only" },
  { id: "order", worldId: "world-1", createdBy: "gm", kind: "organization", name: "Jade Warriors", visibility: "character-specific", visibleToCharacterIds: ["pc-1"] },
];

test("creates a graph with typed, directional relationships and character links", () => {
  const graph = createWorldGraph({
    worldId: "world-1", entities,
    relationships: [{ id: "r1", worldId: "world-1", createdBy: "gm", sourceEntityId: "clan",
      targetEntityId: "city", kind: "based-in", status: "active", visibility: "public", startsOn: "1200-01-01" }],
    characterLinks: [{ id: "l1", worldId: "world-1", characterId: "pc-1", entityId: "order",
      createdBy: "player", kind: "former-member", status: "proposed", visibility: "public" }],
  });
  assert.equal(graph.relationships[0].sourceEntityId, "clan");
  assert.equal(graph.characterLinks[0].status, "proposed");
});

test("rejects duplicate ids, cross-world ownership and missing endpoints", () => {
  assert.throws(() => createWorldGraph({ worldId: "world-1", entities: [entities[0], entities[0]] }), /unique/);
  assert.throws(() => createWorldGraph({ worldId: "world-1", entities: [{ ...entities[0], worldId: "world-2" }] }), /different world/);
  assert.throws(() => createWorldGraph({ worldId: "world-1", entities: [entities[0]], relationships: [{
    id: "r", worldId: "world-1", createdBy: "gm", sourceEntityId: "city", targetEntityId: "missing",
    kind: "allied-with", status: "active", visibility: "public" }] }), /endpoint/);
});

test("validates dates and character-specific visibility", () => {
  assert.throws(() => createWorldGraph({ worldId: "world-1", entities: [{ ...entities[0], visibility: "character-specific" }] }), /requires character ids/);
  assert.throws(() => createWorldGraph({ worldId: "world-1", entities, relationships: [{
    id: "r", worldId: "world-1", createdBy: "gm", sourceEntityId: "clan", targetEntityId: "city",
    kind: "based-in", status: "active", visibility: "public", startsOn: "1300-02-30" }] }), /start date/);
});

test("filters GM-only and character-specific content before returning player view", () => {
  const graph = createWorldGraph({ worldId: "world-1", entities, relationships: [{
    id: "secret", worldId: "world-1", createdBy: "gm", sourceEntityId: "clan",
    targetEntityId: "city", kind: "controls", status: "secret", visibility: "gm-only" }] });
  const player = getVisibleWorldGraph(graph, { isGM: false, characterId: "pc-1" });
  assert.deepEqual(player.entities.map((item) => item.id), ["city", "order"]);
  assert.equal(player.relationships.length, 0);
  assert.equal(getVisibleWorldGraph(graph, { isGM: true }).relationships.length, 1);
});

test("hides character links belonging to another character", () => {
  const graph = createWorldGraph({ worldId: "world-1", entities, characterLinks: [{
    id: "l", worldId: "world-1", characterId: "pc-2", entityId: "city", createdBy: "gm",
    kind: "born-in", status: "approved", visibility: "public" }] });
  assert.equal(getVisibleWorldGraph(graph, { isGM: false, characterId: "pc-1" }).characterLinks.length, 0);
});

test("stores timeline events and returns them in chronological order without changing history", () => {
  const graph = createWorldGraph({ worldId: "world-1", entities });
  const later = { id: "e2", worldId: "world-1", createdBy: "gm", kind: "war-declared",
    title: "War declared", occurredOn: "1400-01-01", entityIds: ["clan", "city"], visibility: "public" };
  const earlier = { id: "e1", worldId: "world-1", createdBy: "gm", kind: "founded",
    title: "City founded", occurredOn: "1200-01-01", entityIds: ["city"], visibility: "public" };
  const withLater = appendWorldTimelineEvent(graph, later);
  const withBoth = appendWorldTimelineEvent(withLater, earlier);
  assert.deepEqual(getWorldTimeline(withBoth).map((event) => event.id), ["e1", "e2"]);
  assert.equal(graph.timelineEvents.length, 0);
  assert.equal(withLater.timelineEvents.length, 1);
});

test("rejects timeline events with missing entities, duplicate ids or invalid dates", () => {
  const base = { id: "event", worldId: "world-1", createdBy: "gm", kind: "founded",
    title: "Founded", occurredOn: "1200-01-01", entityIds: ["city"], visibility: "public" };
  assert.throws(() => createWorldGraph({ worldId: "world-1", entities, timelineEvents: [{ ...base, entityIds: ["unknown"] }] }), /existing entities/);
  assert.throws(() => createWorldGraph({ worldId: "world-1", entities, timelineEvents: [base, base] }), /unique/);
  assert.throws(() => createWorldGraph({ worldId: "world-1", entities, timelineEvents: [{ ...base, occurredOn: "1200-02-30" }] }), /date/);
});

test("does not expose events that reference hidden entities or another character", () => {
  const graph = createWorldGraph({ worldId: "world-1", entities, timelineEvents: [
    { id: "public", worldId: "world-1", createdBy: "gm", kind: "founded", title: "City founded",
      occurredOn: "1200-01-01", entityIds: ["city"], visibility: "public" },
    { id: "secret", worldId: "world-1", createdBy: "gm", kind: "custom", title: "Secret event",
      occurredOn: "1300-01-01", entityIds: ["clan"], visibility: "public" },
    { id: "pc2", worldId: "world-1", createdBy: "gm", kind: "membership-started", title: "Other hero",
      occurredOn: "1300-01-01", entityIds: ["city"], characterIds: ["pc-2"], visibility: "public" },
  ] });
  assert.deepEqual(getVisibleWorldGraph(graph, { isGM: false, characterId: "pc-1" }).timelineEvents.map((event) => event.id), ["public"]);
});

test("ending an active relationship preserves the old snapshot and appends a linked historical event", () => {
  const graph = createWorldGraph({ worldId: "world-1", entities, relationships: [{
    id: "alliance", worldId: "world-1", createdBy: "gm", sourceEntityId: "clan",
    targetEntityId: "city", kind: "allied-with", status: "active", visibility: "public",
    startsOn: "1200-01-01", notes: "A fragile pact",
  }] });
  const ended = endWorldRelationship(graph, {
    relationshipId: "alliance", endedOn: "1300-05-01", createdBy: "gm",
    eventId: "pact-ended", eventTitle: "The pact was broken",
  });
  assert.equal(graph.relationships[0].status, "active");
  assert.equal(graph.relationships[0].endsOn, undefined);
  assert.equal(ended.relationships[0].status, "historical");
  assert.equal(ended.relationships[0].endsOn, "1300-05-01");
  assert.equal(ended.relationships[0].notes, "A fragile pact");
  assert.equal(ended.timelineEvents[0].kind, "relationship-ended");
  assert.deepEqual(ended.timelineEvents[0].relationshipIds, ["alliance"]);
  assert.throws(() => endWorldRelationship(ended, {
    relationshipId: "alliance", endedOn: "1301-01-01", createdBy: "gm",
    eventId: "pact-ended-again", eventTitle: "Duplicate end",
  }), /Only an active relationship/);
});
test("rejects relationship end dates before start and duplicate event ids", () => {
  const graph = createWorldGraph({ worldId: "world-1", entities, relationships: [{
    id: "r", worldId: "world-1", createdBy: "gm", sourceEntityId: "clan",
    targetEntityId: "city", kind: "rivals", status: "active", visibility: "public", startsOn: "1200-01-01",
  }] });
  assert.throws(() => endWorldRelationship(graph, {
    relationshipId: "r", endedOn: "1199-12-31", createdBy: "gm",
    eventId: "e", eventTitle: "Too early",
  }), /End date cannot precede start date/);
  const withExistingEvent = createWorldGraph({ worldId: "world-1", entities, relationships: graph.relationships, timelineEvents: [{
    id: "e", worldId: "world-1", createdBy: "gm", kind: "custom", title: "Existing",
    occurredOn: "1200-06-01", entityIds: ["city"], visibility: "public",
  }] });
  assert.throws(() => endWorldRelationship(withExistingEvent, {
    relationshipId: "r", endedOn: "1201-01-01", createdBy: "gm",
    eventId: "e", eventTitle: "Duplicate",
  }), /unique/);
});
test("GM projection includes character links while player projections remain character-scoped", () => {
  const graph = createWorldGraph({ worldId: "world-1", entities, characterLinks: [{
    id: "link-pc2", worldId: "world-1", characterId: "pc-2", entityId: "city",
    createdBy: "gm", kind: "born-in", status: "approved", visibility: "public",
  }] });
  assert.equal(getVisibleWorldGraph(graph, { isGM: true }).characterLinks.length, 1);
  assert.equal(getVisibleWorldGraph(graph, { isGM: false, characterId: "pc-1" }).characterLinks.length, 0);
});
test("timeline events cannot reveal a hidden relationship", () => {
  const graph = createWorldGraph({ worldId: "world-1", entities, relationships: [{
    id: "hidden-rel", worldId: "world-1", createdBy: "gm", sourceEntityId: "city",
    targetEntityId: "order", kind: "allied-with", status: "active", visibility: "gm-only",
  }], timelineEvents: [{
    id: "hidden-rel-event", worldId: "world-1", createdBy: "gm", kind: "relationship-ended",
    title: "A secret ended", occurredOn: "1300-01-01", entityIds: ["city", "order"],
    relationshipIds: ["hidden-rel"], visibility: "public",
  }] });
  assert.equal(getVisibleWorldGraph(graph, { isGM: false, characterId: "pc-1" }).timelineEvents.length, 0);
});

test("copies caller-owned visibility and timeline arrays when creating a graph", () => {
  const allowed = ["pc-1"];
  const affectedCharacters = ["pc-1"];
  const graph = createWorldGraph({
    worldId: "world-1",
    entities: [{ ...entities[0], visibility: "character-specific", visibleToCharacterIds: allowed }],
    timelineEvents: [{
      id: "private-event", worldId: "world-1", createdBy: "gm", kind: "custom",
      title: "Private event", occurredOn: "1200-01-01", entityIds: ["city"],
      characterIds: affectedCharacters, visibility: "public",
    }],
  });
  allowed.push("pc-2");
  affectedCharacters.push("pc-2");
  assert.deepEqual(graph.entities[0].visibleToCharacterIds, ["pc-1"]);
  assert.deepEqual(graph.timelineEvents[0].characterIds, ["pc-1"]);
});
