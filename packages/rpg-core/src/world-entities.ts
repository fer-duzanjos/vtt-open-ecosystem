export type WorldEntityKind = "location" | "organization" | "person" | "culture";
export type WorldVisibility = "public" | "gm-only" | "character-specific" | "rumor";
export type WorldRelationshipStatus = "active" | "historical" | "disputed" | "rumored" | "secret";

export type WorldRelationshipKind =
  | "based-in" | "controls" | "claims-territory" | "allied-with" | "rivals"
  | "at-war-with" | "leads" | "resides-in" | "headquartered-in"
  | "associated-with" | "custom";

export type CharacterWorldLinkKind =
  | "member" | "descendant" | "former-member" | "ally" | "enemy"
  | "informant" | "fugitive" | "outsider" | "born-in" | "citizen-of"
  | "lives-in" | "serves" | "owes-debt-to" | "custom";

export type WorldTimelineEventKind =
  | "founded" | "dissolved" | "alliance-formed" | "alliance-ended"
  | "war-declared" | "war-ended" | "territory-changed" | "leadership-changed"
  | "membership-started" | "membership-ended" | "relationship-ended" | "exile" | "migration" | "custom";

export interface WorldEntity {
  readonly id: string;
  readonly worldId: string;
  readonly createdBy: string;
  readonly kind: WorldEntityKind;
  readonly name: string;
  readonly visibility: WorldVisibility;
  readonly visibleToCharacterIds?: readonly string[];
  readonly description?: string;
  readonly archived?: boolean;
}

export interface WorldRelationship {
  readonly id: string;
  readonly worldId: string;
  readonly createdBy: string;
  readonly sourceEntityId: string;
  readonly targetEntityId: string;
  readonly kind: WorldRelationshipKind;
  readonly status: WorldRelationshipStatus;
  readonly visibility: WorldVisibility;
  readonly visibleToCharacterIds?: readonly string[];
  readonly startsOn?: string;
  readonly endsOn?: string;
  readonly notes?: string;
}

export interface CharacterWorldLink {
  readonly id: string;
  readonly worldId: string;
  readonly characterId: string;
  readonly entityId: string;
  readonly createdBy: string;
  readonly kind: CharacterWorldLinkKind;
  readonly status: "proposed" | "approved" | "rejected" | "historical";
  readonly visibility: WorldVisibility;
  readonly visibleToCharacterIds?: readonly string[];
  readonly startsOn?: string;
  readonly endsOn?: string;
  readonly notes?: string;
}

export interface WorldTimelineEvent {
  readonly id: string;
  readonly worldId: string;
  readonly createdBy: string;
  readonly kind: WorldTimelineEventKind;
  readonly title: string;
  readonly description?: string;
  /** In-world date, not the date the record was entered. */
  readonly occurredOn: string;
  /** IDs of world entities affected by this event. */
  readonly entityIds: readonly string[];
  /** Optional character IDs affected by this event. */
  readonly characterIds?: readonly string[];
  readonly relationshipIds?: readonly string[];
  readonly visibility: WorldVisibility;
  readonly visibleToCharacterIds?: readonly string[];
}

export interface WorldGraph {
  readonly worldId: string;
  readonly entities: readonly WorldEntity[];
  readonly relationships: readonly WorldRelationship[];
  readonly characterLinks: readonly CharacterWorldLink[];
  readonly timelineEvents: readonly WorldTimelineEvent[];
}

export interface CreateWorldGraphInput {
  readonly worldId: string;
  readonly entities: readonly WorldEntity[];
  readonly relationships?: readonly WorldRelationship[];
  readonly characterLinks?: readonly CharacterWorldLink[];
  readonly timelineEvents?: readonly WorldTimelineEvent[];
}

export function createWorldGraph(input: CreateWorldGraphInput): WorldGraph {
  requireText(input.worldId, "World id");
  const entities = input.entities.map((entity) => ({ ...entity, visibleToCharacterIds: entity.visibleToCharacterIds ? [...entity.visibleToCharacterIds] : undefined }));
  const relationships = (input.relationships ?? []).map((item) => ({ ...item, visibleToCharacterIds: item.visibleToCharacterIds ? [...item.visibleToCharacterIds] : undefined }));
  const characterLinks = (input.characterLinks ?? []).map((item) => ({ ...item, visibleToCharacterIds: item.visibleToCharacterIds ? [...item.visibleToCharacterIds] : undefined }));
  const timelineEvents = (input.timelineEvents ?? []).map((item) => ({ ...item, entityIds: [...item.entityIds], relationshipIds: item.relationshipIds ? [...item.relationshipIds] : undefined, characterIds: item.characterIds ? [...item.characterIds] : undefined, visibleToCharacterIds: item.visibleToCharacterIds ? [...item.visibleToCharacterIds] : undefined }));
  const entityIds = uniqueIds(entities, "World entity");
  uniqueIds(relationships, "World relationship");
  uniqueIds(characterLinks, "Character-world link");
  uniqueIds(timelineEvents, "World timeline event");

  for (const entity of entities) {
    requireText(entity.id, "Entity id");
    requireText(entity.createdBy, "Entity creator");
    requireText(entity.name, "Entity name");
    if (entity.worldId !== input.worldId) throw new RangeError("Entity belongs to a different world.");
    assertOneOf(entity.kind, ["location", "organization", "person", "culture"], "entity kind");
    validateVisibility(entity.visibility, entity.visibleToCharacterIds);
  }

  for (const relationship of relationships) {
    requireText(relationship.createdBy, "Relationship creator");
    if (relationship.worldId !== input.worldId) throw new RangeError("Relationship belongs to a different world.");
    if (relationship.sourceEntityId === relationship.targetEntityId) throw new RangeError("A world relationship must connect two different entities.");
    if (!entityIds.has(relationship.sourceEntityId) || !entityIds.has(relationship.targetEntityId)) {
      throw new RangeError("World relationship endpoint was not found in this world.");
    }
    assertOneOf(relationship.kind, [
      "based-in", "controls", "claims-territory", "allied-with", "rivals", "at-war-with",
      "leads", "resides-in", "headquartered-in", "associated-with", "custom",
    ], "relationship kind");
    assertOneOf(relationship.status, ["active", "historical", "disputed", "rumored", "secret"], "relationship status");
    validateVisibility(relationship.visibility, relationship.visibleToCharacterIds);
    validateDateRange(relationship.startsOn, relationship.endsOn);
  }

  for (const link of characterLinks) {
    requireText(link.createdBy, "Character link creator");
    requireText(link.characterId, "Character id");
    if (link.worldId !== input.worldId) throw new RangeError("Character link belongs to a different world.");
    if (!entityIds.has(link.entityId)) throw new RangeError("Character link entity was not found in this world.");
    assertOneOf(link.kind, [
      "member", "descendant", "former-member", "ally", "enemy", "informant", "fugitive",
      "outsider", "born-in", "citizen-of", "lives-in", "serves", "owes-debt-to", "custom",
    ], "character link kind");
    assertOneOf(link.status, ["proposed", "approved", "rejected", "historical"], "character link status");
    validateVisibility(link.visibility, link.visibleToCharacterIds);
    validateDateRange(link.startsOn, link.endsOn);
  }

  for (const event of timelineEvents) {
    requireText(event.createdBy, "Timeline event creator");
    requireText(event.title, "Timeline event title");
    if (event.worldId !== input.worldId) throw new RangeError("Timeline event belongs to a different world.");
    assertOneOf(event.kind, [
      "founded", "dissolved", "alliance-formed", "alliance-ended", "war-declared", "war-ended",
      "territory-changed", "leadership-changed", "membership-started", "membership-ended",
      "relationship-ended", "exile", "migration", "custom",
    ], "timeline event kind");
    validateDateRange(event.occurredOn);
    if (!event.entityIds.length || event.entityIds.some((id) => !entityIds.has(id))) {
      throw new RangeError("Timeline event must reference existing entities in this world.");
    }
    if (event.characterIds?.some((id) => !id.trim())) throw new RangeError("Timeline event character ids cannot be empty.");
    if (event.relationshipIds?.some((id) => !relationships.some((relationship) => relationship.id === id))) throw new RangeError("Timeline event must reference existing relationships in this world.");
    validateVisibility(event.visibility, event.visibleToCharacterIds);
  }

  return { worldId: input.worldId, entities, relationships, characterLinks, timelineEvents };
}

/** Adds an event without rewriting prior events; returns a new graph snapshot. */
export function appendWorldTimelineEvent(graph: WorldGraph, event: WorldTimelineEvent): WorldGraph {
  return createWorldGraph({
    ...graph,
    timelineEvents: [...graph.timelineEvents, event],
  });
}


/** Ends an active relationship and records the change without rewriting prior snapshots. */
export function endWorldRelationship(
  graph: WorldGraph,
  input: {
    readonly relationshipId: string;
    readonly endedOn: string;
    readonly createdBy: string;
    readonly eventId: string;
    readonly eventTitle: string;
    readonly eventDescription?: string;
  },
): WorldGraph {
  requireText(input.relationshipId, "Relationship id");
  requireText(input.createdBy, "Relationship end creator");
  requireText(input.eventId, "Timeline event id");
  requireText(input.eventTitle, "Timeline event title");
  validateDateRange(undefined, input.endedOn);
  const relationship = graph.relationships.find((item) => item.id === input.relationshipId);
  if (!relationship) throw new RangeError("World relationship was not found.");
  if (relationship.status !== "active") throw new RangeError("Only an active relationship can be ended.");
  if (relationship.startsOn && input.endedOn < relationship.startsOn) throw new RangeError("End date cannot precede start date.");
  const updatedRelationship: WorldRelationship = { ...relationship, status: "historical", endsOn: input.endedOn };
  const event: WorldTimelineEvent = {
    id: input.eventId, worldId: graph.worldId, createdBy: input.createdBy,
    kind: "relationship-ended", title: input.eventTitle,
    ...(input.eventDescription ? { description: input.eventDescription } : {}),
    occurredOn: input.endedOn,
    entityIds: [relationship.sourceEntityId, relationship.targetEntityId],
    relationshipIds: [relationship.id],
    visibility: relationship.visibility,
    ...(relationship.visibleToCharacterIds ? { visibleToCharacterIds: relationship.visibleToCharacterIds } : {}),
  };
  return createWorldGraph({
    ...graph,
    relationships: graph.relationships.map((item) => item.id === relationship.id ? updatedRelationship : item),
    timelineEvents: [...graph.timelineEvents, event],
  });
}

/** Returns events in chronological order, preserving insertion order for equal dates. */
export function getWorldTimeline(graph: WorldGraph): readonly WorldTimelineEvent[] {
  return graph.timelineEvents
    .map((event, index) => ({ event, index }))
    .sort((a, b) => a.event.occurredOn.localeCompare(b.event.occurredOn) || a.index - b.index)
    .map(({ event }) => event);
}

export function getVisibleWorldGraph(
  graph: WorldGraph,
  viewer: { readonly isGM: boolean; readonly characterId?: string },
): WorldGraph {
  const visible = (item: { visibility: WorldVisibility; visibleToCharacterIds?: readonly string[] }) => {
    if (viewer.isGM) return true;
    if (item.visibility === "public" || item.visibility === "rumor") return true;
    return item.visibility === "character-specific" &&
      !!viewer.characterId && !!item.visibleToCharacterIds?.includes(viewer.characterId);
  };
  const entities = graph.entities.filter(visible);
  const visibleIds = new Set(entities.map((item) => item.id));
  return {
    worldId: graph.worldId,
    entities,
    relationships: graph.relationships.filter((item) =>
      visible(item) && visibleIds.has(item.sourceEntityId) && visibleIds.has(item.targetEntityId)),
    characterLinks: graph.characterLinks.filter((item) =>
      visible(item) && (viewer.isGM || item.characterId === viewer.characterId) && visibleIds.has(item.entityId)),
    timelineEvents: graph.timelineEvents.filter((item) =>
      visible(item) && item.entityIds.every((id) => visibleIds.has(id)) &&
      (!item.relationshipIds?.length || item.relationshipIds.every((id) => graph.relationships.some((relationship) => relationship.id === id && visible(relationship)))) &&
      (!item.characterIds?.length || viewer.isGM || item.characterIds.includes(viewer.characterId ?? ""))),
  };
}

function uniqueIds<T extends { readonly id: string }>(items: readonly T[], label: string): Set<string> {
  const ids = new Set<string>();
  for (const item of items) {
    requireText(item.id, label + " id");
    if (ids.has(item.id)) throw new RangeError(label + " ids must be unique.");
    ids.add(item.id);
  }
  return ids;
}

function requireText(value: string, label: string): void {
  if (typeof value !== "string" || !value.trim()) throw new RangeError(label + " is required.");
}

function assertOneOf<T extends string>(value: string, choices: readonly T[], label: string): asserts value is T {
  if (!choices.includes(value as T)) throw new RangeError("Invalid " + label + ".");
}

function validateVisibility(visibility: WorldVisibility, characterIds?: readonly string[]): void {
  assertOneOf(visibility, ["public", "gm-only", "character-specific", "rumor"], "visibility");
  if (visibility === "character-specific" && (!characterIds?.length || characterIds.some((id) => !id.trim()))) {
    throw new RangeError("Character-specific visibility requires character ids.");
  }
  if (visibility !== "character-specific" && characterIds?.length) {
    throw new RangeError("Character ids are only valid for character-specific visibility.");
  }
}

function validateDateRange(startsOn?: string, endsOn?: string): void {
  const valid = (value: string) => /^\d{4}-\d{2}-\d{2}$/.test(value) &&
    !Number.isNaN(Date.parse(value)) && new Date(value).toISOString().slice(0, 10) === value;
  if (startsOn !== undefined && !valid(startsOn)) throw new RangeError("Invalid relationship start date.");
  if (endsOn !== undefined && !valid(endsOn)) throw new RangeError("Invalid relationship end date.");
  if (startsOn && endsOn && endsOn < startsOn) throw new RangeError("End date cannot precede start date.");
}
