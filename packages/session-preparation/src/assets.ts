import type { PreparationGraph } from "./index.js";

export type AssetSuggestionPurpose =
  | "scene-illustration" | "npc-portrait" | "creature-portrait" | "location-art"
  | "tactical-map" | "handout" | "token" | "ambience" | "other";
export type AssetSuggestionStatus =
  | "suggested" | "approved" | "skipped" | "in-progress" | "ready" | "rejected";
export type AssetSuggestionVisibility = "gm-only" | "player-facing" | "reveal-controlled";

export interface AssetSuggestion {
  readonly id: string;
  readonly preparationId: string;
  readonly purpose: AssetSuggestionPurpose;
  readonly title: string;
  readonly createdBy: string;
  readonly status: AssetSuggestionStatus;
  readonly visibility: AssetSuggestionVisibility;
  readonly nodeIds: readonly string[];
  readonly sourcePassageIds: readonly string[];
  readonly brief?: string;
  readonly constraints?: readonly string[];
  readonly existingAssetId?: string;
}

export function createAssetSuggestion(
  graph: PreparationGraph,
  input: AssetSuggestion,
): AssetSuggestion {
  requireText(input.id, "Asset suggestion id");
  requireText(input.title, "Asset suggestion title");
  requireText(input.createdBy, "Asset suggestion creator");
  if (input.preparationId !== graph.preparation.id) {
    throw new RangeError("Asset suggestion belongs to a different preparation.");
  }
  oneOf(input.purpose, ["scene-illustration", "npc-portrait", "creature-portrait", "location-art", "tactical-map", "handout", "token", "ambience", "other"], "asset purpose");
  oneOf(input.status, ["suggested", "approved", "skipped", "in-progress", "ready", "rejected"], "asset status");
  oneOf(input.visibility, ["gm-only", "player-facing", "reveal-controlled"], "asset visibility");
  unique(input.nodeIds, "Asset node");
  unique(input.sourcePassageIds, "Asset source passage");
  const nodeIds = new Set(graph.nodes.map((node) => node.id));
  const passageIds = new Set(graph.passages.map((passage) => passage.id));
  if (input.nodeIds.some((id) => !nodeIds.has(id))) throw new RangeError("Asset suggestion references a node outside this preparation.");
  if (input.sourcePassageIds.some((id) => !passageIds.has(id))) throw new RangeError("Asset suggestion references a source passage outside this preparation.");
  if (input.purpose === "tactical-map" && !input.brief?.trim()) {
    throw new RangeError("Tactical map suggestions require a spatial brief.");
  }
  return {
    ...input,
    nodeIds: [...input.nodeIds],
    sourcePassageIds: [...input.sourcePassageIds],
    constraints: input.constraints ? [...input.constraints] : undefined,
  };
}

/** Approval is a review decision only; it never publishes or reveals an asset. */
export function setAssetSuggestionStatus(
  graph: PreparationGraph,
  suggestion: AssetSuggestion,
  status: AssetSuggestionStatus,
): AssetSuggestion {
  const validated = createAssetSuggestion(graph, suggestion);
  oneOf(status, ["suggested", "approved", "skipped", "in-progress", "ready", "rejected"], "asset status");
  return { ...validated, status };
}

function unique(values: readonly string[], label: string): void {
  if (new Set(values).size !== values.length || values.some((value) => !value.trim())) {
    throw new RangeError(label + " references must be unique non-empty ids.");
  }
}
function requireText(value: string, label: string): void {
  if (typeof value !== "string" || !value.trim()) throw new RangeError(label + " is required.");
}
function oneOf<T extends string>(value: string, choices: readonly T[], label: string): asserts value is T {
  if (!choices.includes(value as T)) throw new RangeError("Invalid " + label + ".");
}
