import type { PreparationEdge, PreparationGraph, PreparationNode } from "./index.js";

export interface StoryRoute {
  readonly targetNodeId: string;
  readonly nodeIds: readonly string[];
  readonly edgeIds: readonly string[];
}
export interface StoryRouteAnalysis {
  readonly routes: readonly StoryRoute[];
  readonly unreachableTargetNodeIds: readonly string[];
  readonly truncatedTargetNodeIds: readonly string[];
  readonly choicesWithoutConsequences: readonly string[];
}

/** Returns explicitly authored simple routes; optional content is never an error. */
export function analyzeStoryRoutes(
  graph: PreparationGraph,
  startNodeIds: readonly string[],
  targetNodeIds: readonly string[],
  maxRoutesPerTarget = 10,
): StoryRouteAnalysis {
  if (!Number.isInteger(maxRoutesPerTarget) || maxRoutesPerTarget < 1 || maxRoutesPerTarget > 100) {
    throw new RangeError("Maximum routes per target must be an integer from 1 to 100.");
  }
  const nodes = new Map(graph.nodes.map((node) => [node.id, node]));
  const edgesByFrom = new Map<string, PreparationEdge[]>();
  const adjacency = new Map<string, Array<{ nodeId: string; edge: PreparationEdge }>>();
  const add = (from: string, item: { nodeId: string; edge: PreparationEdge }): void => {
    const list = adjacency.get(from) ?? [];
    list.push(item);
    adjacency.set(from, list);
  };
  for (const edge of graph.edges) {
    if (!nodes.has(edge.fromNodeId) || !nodes.has(edge.toNodeId)) continue;
    if (["reveals", "precedes", "leads-to", "results-in"].includes(edge.kind)) {
      add(edge.fromNodeId, { nodeId: edge.toNodeId, edge });
    } else if (edge.kind === "alternative-to") {
      add(edge.fromNodeId, { nodeId: edge.toNodeId, edge });
      add(edge.toNodeId, { nodeId: edge.fromNodeId, edge });
    }
    if (edge.kind === "results-in") {
      const list = edgesByFrom.get(edge.fromNodeId) ?? [];
      list.push(edge);
      edgesByFrom.set(edge.fromNodeId, list);
    }
  }

  const routes: StoryRoute[] = [];
  const unreachableTargetNodeIds: string[] = [];
  const truncatedTargetNodeIds: string[] = [];
  for (const targetId of targetNodeIds) {
    if (!nodes.has(targetId)) {
      unreachableTargetNodeIds.push(targetId);
      continue;
    }
    const targetRoutes: StoryRoute[] = [];
    let truncated = false;
    const visit = (currentId: string, nodeIds: string[], edgeIds: string[], visited: Set<string>): void => {
      if (targetRoutes.length >= maxRoutesPerTarget) {
        truncated = true;
        return;
      }
      if (currentId === targetId) {
        targetRoutes.push({ targetNodeId: targetId, nodeIds: [...nodeIds], edgeIds: [...edgeIds] });
        return;
      }
      for (const next of adjacency.get(currentId) ?? []) {
        if (visited.has(next.nodeId)) continue;
        visited.add(next.nodeId);
        visit(next.nodeId, [...nodeIds, next.nodeId], [...edgeIds, next.edge.id], visited);
        visited.delete(next.nodeId);
        if (targetRoutes.length >= maxRoutesPerTarget) {
          if ((adjacency.get(currentId) ?? []).some((candidate) => !visited.has(candidate.nodeId))) truncated = true;
          return;
        }
      }
    };
    for (const startId of startNodeIds) {
      if (!nodes.has(startId)) continue;
      visit(startId, [startId], [], new Set([startId]));
      if (targetRoutes.length >= maxRoutesPerTarget) break;
    }
    if (targetRoutes.length === 0) unreachableTargetNodeIds.push(targetId);
    else routes.push(...targetRoutes);
    if (truncated) truncatedTargetNodeIds.push(targetId);
  }

  const choiceIds = graph.nodes.filter((node) => node.type === "player-prompt").map((node) => node.id);
  const choicesWithoutConsequences = choiceIds.filter((id) =>
    !(edgesByFrom.get(id) ?? []).some((edge) => edge.kind === "results-in"));
  return { routes, unreachableTargetNodeIds, truncatedTargetNodeIds, choicesWithoutConsequences };
}

export function getStoryNode(graph: PreparationGraph, nodeId: string): PreparationNode | undefined {
  return graph.nodes.find((node) => node.id === nodeId);
}
