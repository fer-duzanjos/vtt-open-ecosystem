export type PreparationStatus = "draft" | "in-review" | "ready" | "archived";
export type SourceKind = "document" | "pasted-notes";
export type SourceStatus = "active" | "superseded" | "archived";
export type SourceClassification = "source-explicit" | "source-normalized" | "inferred" | "gm-authored";
export type ReviewStatus = "suggested" | "accepted" | "rejected" | "edited";
export type PreparationVisibility = "gm-only" | "player-facing" | "reveal-controlled" | "character-specific";
export type PreparationNodeType =
  | "act" | "scene" | "beat" | "npc" | "location" | "creature" | "faction"
  | "clue" | "test" | "dialogue" | "read-aloud" | "gm-note" | "player-prompt"
  | "object" | "reward" | "encounter" | "handout" | "other";
export type PreparationEdgeKind =
  | "precedes" | "alternative-to" | "reveals" | "requires" | "triggered-by"
  | "consequence-of" | "located-at" | "involves" | "supports-clue" | "offers-choice" | "leads-to" | "results-in" | "custom";

export interface SessionPreparation {
  readonly id: string;
  readonly createdBy: string;
  readonly title: string;
  readonly status: PreparationStatus;
  readonly sourceIds: readonly string[];
  readonly campaignId?: string;
  readonly sessionId?: string;
  readonly summary?: string;
  readonly expectedDurationMinutes?: number;
  readonly locale?: string;
}

export interface PreparationSource {
  readonly id: string;
  readonly preparationId: string;
  readonly createdBy: string;
  readonly kind: SourceKind;
  readonly displayName: string;
  readonly contentFingerprint: string;
  readonly status: SourceStatus;
  readonly version: number;
}

export type PassageLocator =
  | { readonly kind: "page-paragraph"; readonly page: number; readonly paragraph: number }
  | { readonly kind: "heading-paragraph"; readonly heading: string; readonly paragraph: number }
  | { readonly kind: "text-offset"; readonly start: number; readonly end: number };

export interface PreparationSourcePassage {
  readonly id: string;
  readonly preparationId: string;
  readonly sourceId: string;
  readonly sourceVersion: number;
  readonly locator: PassageLocator;
  readonly excerpt?: string;
  readonly stale?: boolean;
}

export interface PreparationNode {
  readonly id: string;
  readonly preparationId: string;
  readonly createdBy: string;
  readonly type: PreparationNodeType;
  readonly title: string;
  readonly body?: string;
  readonly parentId?: string;
  readonly sortOrder?: number;
  readonly sourcePassageIds: readonly string[];
  readonly sourceClassification: SourceClassification;
  readonly reviewStatus: ReviewStatus;
  readonly visibility: PreparationVisibility;
  readonly visibleToCharacterIds?: readonly string[];
}

export interface PreparationEdge {
  readonly id: string;
  readonly preparationId: string;
  readonly fromNodeId: string;
  readonly toNodeId: string;
  readonly kind: PreparationEdgeKind;
}

export interface PreparationGraph {
  readonly preparation: SessionPreparation;
  readonly sources: readonly PreparationSource[];
  readonly passages: readonly PreparationSourcePassage[];
  readonly nodes: readonly PreparationNode[];
  readonly edges: readonly PreparationEdge[];
}

export interface CreatePreparationGraphInput extends PreparationGraph {}

export interface PreparationViewer {
  readonly role: "gm" | "player";
  readonly characterId?: string;
  readonly revealedNodeIds?: readonly string[];
}

export interface PlayerPreparationNode extends Omit<PreparationNode, "sourcePassageIds" | "sourceClassification"> {}

export interface PlayerPreparationProjection {
  readonly preparation: Omit<SessionPreparation, "sourceIds">;
  readonly nodes: readonly PlayerPreparationNode[];
  readonly edges: readonly PreparationEdge[];
}

export function createPreparationGraph(input: CreatePreparationGraphInput): PreparationGraph {
  const preparation = { ...input.preparation, sourceIds: [...input.preparation.sourceIds] };
  requireText(preparation.id, "Preparation id");
  requireText(preparation.createdBy, "Preparation creator");
  requireText(preparation.title, "Preparation title");
  oneOf(preparation.status, ["draft", "in-review", "ready", "archived"], "preparation status");
  if (preparation.expectedDurationMinutes !== undefined &&
      (!Number.isInteger(preparation.expectedDurationMinutes) || preparation.expectedDurationMinutes <= 0)) {
    throw new RangeError("Expected duration must be a positive integer.");
  }

  const sources = input.sources.map((source) => ({ ...source }));
  const passages = input.passages.map((passage) => ({ ...passage, locator: { ...passage.locator } }));
  const nodes = input.nodes.map((node) => ({
    ...node,
    sourcePassageIds: [...node.sourcePassageIds],
    visibleToCharacterIds: node.visibleToCharacterIds ? [...node.visibleToCharacterIds] : undefined,
  }));
  const edges = input.edges.map((edge) => ({ ...edge }));

  const sourceIds = unique(sources, "Source");
  const passageIds = unique(passages, "Source passage");
  const nodeIds = unique(nodes, "Preparation node");
  unique(edges, "Preparation edge");

  if (new Set(preparation.sourceIds).size !== preparation.sourceIds.length ||
      preparation.sourceIds.some((id) => !sourceIds.has(id)) ||
      sources.some((source) => source.preparationId !== preparation.id || !preparation.sourceIds.includes(source.id))) {
    throw new RangeError("Preparation source registry must exactly match its source records.");
  }

  for (const source of sources) {
    requireText(source.createdBy, "Source creator");
    requireText(source.displayName, "Source display name");
    requireText(source.contentFingerprint, "Source fingerprint");
    oneOf(source.kind, ["document", "pasted-notes"], "source kind");
    oneOf(source.status, ["active", "superseded", "archived"], "source status");
    if (source.preparationId !== preparation.id || !Number.isInteger(source.version) || source.version < 1) {
      throw new RangeError("Invalid source ownership or version.");
    }
  }

  for (const passage of passages) {
    if (passage.preparationId !== preparation.id || !sourceIds.has(passage.sourceId)) {
      throw new RangeError("Source passage must reference a source in this preparation.");
    }
    const source = sources.find((item) => item.id === passage.sourceId)!;
    if (passage.sourceVersion > source.version ||
        (passage.sourceVersion < source.version && passage.stale !== true) ||
        (passage.sourceVersion === source.version && passage.stale === true)) {
      throw new RangeError("Older source passages must be explicitly marked stale; future or incorrectly stale versions are invalid.");
    }
    validateLocator(passage.locator);
  }

  for (const node of nodes) {
    requireText(node.createdBy, "Node creator");
    requireText(node.title, "Node title");
    if (node.preparationId !== preparation.id) throw new RangeError("Node belongs to a different preparation.");
    oneOf(node.type, ["act", "scene", "beat", "npc", "location", "creature", "faction", "clue", "test", "dialogue", "read-aloud", "gm-note", "player-prompt", "object", "reward", "encounter", "handout", "other"], "node type");
    oneOf(node.sourceClassification, ["source-explicit", "source-normalized", "inferred", "gm-authored"], "source classification");
    oneOf(node.reviewStatus, ["suggested", "accepted", "rejected", "edited"], "review status");
    validateVisibility(node.visibility, node.visibleToCharacterIds);
    if (node.sourceClassification !== "gm-authored" && node.sourcePassageIds.length === 0) {
      throw new RangeError("Source-derived nodes require at least one source passage.");
    }
    if (node.sourcePassageIds.some((id) => !passageIds.has(id))) {
      throw new RangeError("Node references a source passage outside this preparation.");
    }
    if (node.parentId && !nodeIds.has(node.parentId)) throw new RangeError("Node parent was not found.");
    if (node.parentId === node.id) throw new RangeError("A node cannot be its own parent.");
  }

  assertAcyclicParents(nodes);

  for (const edge of edges) {
    if (edge.preparationId !== preparation.id || !nodeIds.has(edge.fromNodeId) || !nodeIds.has(edge.toNodeId)) {
      throw new RangeError("Preparation edge endpoints must exist in the same preparation.");
    }
    oneOf(edge.kind, ["precedes", "alternative-to", "reveals", "requires", "triggered-by", "consequence-of", "located-at", "involves", "supports-clue", "offers-choice", "leads-to", "results-in", "custom"], "edge kind");
  }

  return { preparation, sources, passages, nodes, edges };
}

export function projectPreparationGraph(graph: PreparationGraph, viewer: PreparationViewer): PreparationGraph | PlayerPreparationProjection {
  if (viewer.role === "gm") return graph;
  const revealed = new Set(viewer.revealedNodeIds ?? []);
  const visible = (node: PreparationNode): boolean => {
    if (node.visibility === "player-facing") return true;
    if (node.visibility === "character-specific") return !!viewer.characterId && !!node.visibleToCharacterIds?.includes(viewer.characterId);
    if (node.visibility === "reveal-controlled") return revealed.has(node.id);
    return false;
  };
  const initiallyVisible = new Set(graph.nodes.filter(visible).map((node) => node.id));
  const byId = new Map(graph.nodes.map((node) => [node.id, node]));
  // A visible child must not disclose the existence or identity of a hidden parent.
  const nodes = graph.nodes.filter((node) => {
    if (!initiallyVisible.has(node.id)) return false;
    let parentId = node.parentId;
    while (parentId) {
      if (!initiallyVisible.has(parentId)) return false;
      parentId = byId.get(parentId)?.parentId;
    }
    return true;
  });
  const visibleIds = new Set(nodes.map((node) => node.id));
  // Player projections deliberately omit source names, excerpts, fingerprints and provenance.
  // Those records can reveal GM-only document contents even when their linked node is public.
  return {
    preparation: (({ sourceIds: _sourceIds, ...metadata }) => metadata)(graph.preparation),
    nodes: nodes.map(({ sourcePassageIds: _passageIds, sourceClassification: _classification, ...node }) => node),
    edges: graph.edges.filter((edge) => visibleIds.has(edge.fromNodeId) && visibleIds.has(edge.toNodeId)),
  };
}

export function setPreparationNodeReviewStatus(
  graph: PreparationGraph,
  nodeId: string,
  reviewStatus: ReviewStatus,
): PreparationGraph {
  oneOf(reviewStatus, ["suggested", "accepted", "rejected", "edited"], "review status");
  if (!graph.nodes.some((node) => node.id === nodeId)) throw new RangeError("Preparation node was not found.");
  return createPreparationGraph({
    ...graph,
    nodes: graph.nodes.map((node) => node.id === nodeId ? { ...node, reviewStatus } : node),
  });
}

function validateLocator(locator: PassageLocator): void {
  if (locator.kind === "page-paragraph" &&
      (!Number.isInteger(locator.page) || locator.page < 1 || !Number.isInteger(locator.paragraph) || locator.paragraph < 1)) {
    throw new RangeError("Page and paragraph locators must be positive integers.");
  }
  if (locator.kind === "heading-paragraph" &&
      (!locator.heading.trim() || !Number.isInteger(locator.paragraph) || locator.paragraph < 1)) {
    throw new RangeError("Heading and paragraph locator is invalid.");
  }
  if (locator.kind === "text-offset" &&
      (!Number.isInteger(locator.start) || !Number.isInteger(locator.end) || locator.start < 0 || locator.end <= locator.start)) {
    throw new RangeError("Text offset locator is invalid.");
  }
  if (!["page-paragraph", "heading-paragraph", "text-offset"].includes(locator.kind)) {
    throw new RangeError("Unknown source passage locator.");
  }
}

function validateVisibility(visibility: PreparationVisibility, characterIds?: readonly string[]): void {
  oneOf(visibility, ["gm-only", "player-facing", "reveal-controlled", "character-specific"], "visibility");
  if (visibility === "character-specific" &&
      (!characterIds?.length || characterIds.some((id) => !id.trim()))) {
    throw new RangeError("Character-specific visibility requires character ids.");
  }
  if (visibility !== "character-specific" && characterIds?.length) {
    throw new RangeError("Character ids are only valid for character-specific visibility.");
  }
}

function assertAcyclicParents(nodes: readonly PreparationNode[]): void {
  const byId = new Map(nodes.map((node) => [node.id, node]));
  for (const node of nodes) {
    const seen = new Set<string>([node.id]);
    let parentId = node.parentId;
    while (parentId) {
      if (seen.has(parentId)) throw new RangeError("Preparation node hierarchy cannot contain cycles.");
      seen.add(parentId);
      parentId = byId.get(parentId)?.parentId;
    }
  }
}

function unique<T extends { readonly id: string }>(items: readonly T[], label: string): Set<string> {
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

function oneOf<T extends string>(value: string, choices: readonly T[], label: string): asserts value is T {
  if (!choices.includes(value as T)) throw new RangeError("Invalid " + label + ".");
}

export * from "./encounters.js";
export * from "./encounter-runtime.js";

export * from "./bundle.js";

export * from "./story-graph.js";

export * from "./assets.js";

export * from "./live-session.js";

export * from "./source-ingestion.js";
