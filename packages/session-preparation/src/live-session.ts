import type { PreparationGraph, PreparationViewer, PlayerPreparationProjection } from "./index.js";
import { projectPreparationGraph } from "./index.js";

export type LiveSessionStatus = "planned" | "active" | "completed" | "abandoned";
export type LiveNodeDisposition = "completed" | "skipped";
export type LiveSessionEventKind =
  | "session-started" | "position-changed" | "node-completed" | "node-skipped"
  | "node-revealed" | "clue-discovered" | "session-resolved";

export interface LiveSessionEvent {
  readonly id: string;
  readonly kind: LiveSessionEventKind;
  readonly occurredAt: string;
  readonly nodeId?: string;
  readonly detail?: string;
}
export interface LiveSessionState {
  readonly preparationId: string;
  readonly status: LiveSessionStatus;
  readonly revision: number;
  readonly currentNodeId?: string;
  readonly completedNodeIds: readonly string[];
  readonly skippedNodeIds: readonly string[];
  readonly revealedNodeIds: readonly string[];
  readonly discoveredClueIds: readonly string[];
  readonly eventLog: readonly LiveSessionEvent[];
  readonly resolutionReason?: string;
}
export interface LiveSessionEventInput {
  readonly id: string;
  readonly occurredAt: string;
  readonly detail?: string;
}

export function createLiveSessionState(graph: PreparationGraph): LiveSessionState {
  return {
    preparationId: graph.preparation.id, status: "planned", revision: 0,
    completedNodeIds: [], skippedNodeIds: [], revealedNodeIds: [],
    discoveredClueIds: [], eventLog: [],
  };
}

export function startLiveSession(
  graph: PreparationGraph, state: LiveSessionState, nodeId: string,
  expectedRevision: number, event: LiveSessionEventInput,
): LiveSessionState {
  assertRevision(graph, state, expectedRevision);
  if (state.status !== "planned") throw new RangeError("Only a planned session can be started.");
  requireNode(graph, nodeId);
  return append(state, "session-started", event, nodeId, { status: "active", currentNodeId: nodeId });
}

export function moveLiveSession(
  graph: PreparationGraph, state: LiveSessionState, nodeId: string,
  expectedRevision: number, event: LiveSessionEventInput,
): LiveSessionState {
  assertActive(graph, state, expectedRevision);
  requireNode(graph, nodeId);
  if (state.completedNodeIds.includes(nodeId) || state.skippedNodeIds.includes(nodeId)) {
    throw new RangeError("Cannot navigate to a completed or skipped node.");
  }
  if (state.currentNodeId === nodeId) throw new RangeError("Session is already at this node.");
  return append(state, "position-changed", event, nodeId, { currentNodeId: nodeId });
}

export function completeLiveSessionNode(
  graph: PreparationGraph, state: LiveSessionState, nodeId: string,
  expectedRevision: number, event: LiveSessionEventInput,
): LiveSessionState {
  assertActive(graph, state, expectedRevision);
  requireNode(graph, nodeId);
  if (state.completedNodeIds.includes(nodeId) || state.skippedNodeIds.includes(nodeId)) {
    throw new RangeError("Node already has a final session disposition.");
  }
  return append(state, "node-completed", event, nodeId, {
    completedNodeIds: [...state.completedNodeIds, nodeId],
    currentNodeId: state.currentNodeId === nodeId ? undefined : state.currentNodeId,
  });
}

export function skipLiveSessionNode(
  graph: PreparationGraph, state: LiveSessionState, nodeId: string,
  expectedRevision: number, event: LiveSessionEventInput,
): LiveSessionState {
  assertActive(graph, state, expectedRevision);
  requireNode(graph, nodeId);
  if (state.completedNodeIds.includes(nodeId) || state.skippedNodeIds.includes(nodeId)) {
    throw new RangeError("Node already has a final session disposition.");
  }
  return append(state, "node-skipped", event, nodeId, {
    skippedNodeIds: [...state.skippedNodeIds, nodeId],
    currentNodeId: state.currentNodeId === nodeId ? undefined : state.currentNodeId,
  });
}

export function revealLiveSessionNode(
  graph: PreparationGraph, state: LiveSessionState, nodeId: string,
  expectedRevision: number, event: LiveSessionEventInput,
): LiveSessionState {
  assertActive(graph, state, expectedRevision);
  const node = requireNode(graph, nodeId);
  if (node.visibility !== "reveal-controlled") {
    throw new RangeError("Only reveal-controlled nodes can be revealed through the live session.");
  }
  if (state.revealedNodeIds.includes(nodeId)) throw new RangeError("Node is already revealed.");
  return append(state, "node-revealed", event, nodeId, {
    revealedNodeIds: [...state.revealedNodeIds, nodeId],
  });
}

export function discoverLiveSessionClue(
  graph: PreparationGraph, state: LiveSessionState, nodeId: string,
  expectedRevision: number, event: LiveSessionEventInput,
): LiveSessionState {
  assertActive(graph, state, expectedRevision);
  const node = requireNode(graph, nodeId);
  if (node.type !== "clue") throw new RangeError("Only clue nodes can be marked discovered.");
  if (state.discoveredClueIds.includes(nodeId)) throw new RangeError("Clue is already discovered.");
  const revealedNodeIds = node.visibility === "reveal-controlled" && !state.revealedNodeIds.includes(nodeId)
    ? [...state.revealedNodeIds, nodeId] : [...state.revealedNodeIds];
  return append(state, "clue-discovered", event, nodeId, {
    discoveredClueIds: [...state.discoveredClueIds, nodeId], revealedNodeIds,
  });
}

export function resolveLiveSession(
  graph: PreparationGraph, state: LiveSessionState, outcome: "completed" | "abandoned",
  reason: string, expectedRevision: number, event: LiveSessionEventInput,
): LiveSessionState {
  assertActive(graph, state, expectedRevision);
  if (!reason.trim()) throw new RangeError("A resolution reason is required.");
  return append(state, "session-resolved", event, undefined, {
    status: outcome, currentNodeId: undefined, resolutionReason: reason,
  });
}

export function projectLiveSessionForPlayer(
  graph: PreparationGraph, state: LiveSessionState, viewer: Omit<PreparationViewer, "role" | "revealedNodeIds"> = {},
): PlayerPreparationProjection {
  assertPreparation(graph, state);
  return projectPreparationGraph(graph, {
    ...viewer, role: "player", revealedNodeIds: state.revealedNodeIds,
  }) as PlayerPreparationProjection;
}

function append(
  state: LiveSessionState, kind: LiveSessionEventKind, input: LiveSessionEventInput,
  nodeId: string | undefined, patch: Partial<LiveSessionState>,
): LiveSessionState {
  if (!input.id.trim() || !input.occurredAt.trim()) throw new RangeError("Event id and timestamp are required.");
  if (state.eventLog.some((item) => item.id === input.id)) throw new RangeError("Live session event ids must be unique.");
  const event: LiveSessionEvent = {
    id: input.id, kind, occurredAt: input.occurredAt,
    ...(nodeId ? { nodeId } : {}), ...(input.detail ? { detail: input.detail } : {}),
  };
  return { ...state, ...patch, revision: state.revision + 1, eventLog: [...state.eventLog, event] };
}
function assertPreparation(graph: PreparationGraph, state: LiveSessionState): void {
  if (state.preparationId !== graph.preparation.id) throw new RangeError("Live session belongs to a different preparation.");
}
function assertRevision(graph: PreparationGraph, state: LiveSessionState, revision: number): void {
  assertPreparation(graph, state);
  if (state.revision !== revision) throw new RangeError("Live session revision conflict.");
}
function assertActive(graph: PreparationGraph, state: LiveSessionState, revision: number): void {
  assertRevision(graph, state, revision);
  if (state.status !== "active") throw new RangeError("Live session must be active.");
}
function requireNode(graph: PreparationGraph, nodeId: string) {
  const node = graph.nodes.find((item) => item.id === nodeId);
  if (!node) throw new RangeError("Live session node was not found.");
  return node;
}
