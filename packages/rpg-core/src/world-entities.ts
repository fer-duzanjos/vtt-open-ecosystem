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

export interface WorldGraph {
  readonly worldId: string;
  readonly entities: readonly WorldEntity[];
  readonly relationships: readonly WorldRelationship[];
  readonly characterLinks: readonly CharacterWorldLink[];
}

export interface CreateWorldGraphInput {
  readonly worldId: string;
  readonly entities: readonly WorldEntity[];
  readonly relationships?: readonly WorldRelationship[];
  readonly characterLinks?: readonly CharacterWorldLink[];
}

/** Builds a validated, immutable-by-contract graph snapshot; it does not persist or authorize access. */
export function createWorldGraph(input: CreateWorldGraphInput): WorldGraph {
  requireText(input.worldId, "World id");
  const entities = input.entities.map((entity) => ({ ...entity }));
  const relationships = (input.relationships ?? []).map((item) => ({ ...item }));
  const characterLinks = (input.characterLinks ?? []).map((item) => ({ ...item }));
  const entityIds = uniqueIds(entities, "World entity");
  uniqueIds(relationships, "World relationship");
  uniqueIds(characterLinks, "Character-world link");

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
    if (relationship.sourceEntityId === relationship.targetEntityId) {
      throw new RangeError("A world relationship must connect two different entities.");
    }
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

  return { worldId: input.worldId, entities, relationships, characterLinks };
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
      visible(item) && item.characterId === viewer.characterId && visibleIds.has(item.entityId)),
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
