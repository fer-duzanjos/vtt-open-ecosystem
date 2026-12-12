import type { PreparationEdge, PreparationGraph, PreparationNode } from "./index.js";

export interface StoryRoute {
  readonly targetNodeId: string;
  readonly nodeIds: readonly string[];
  readonly edgeIds: readonly string[];
}

export interface StoryRouteAnalysis {
  readonly routes: readonly StoryRoute[];
  readonly unreachableTargetNodeIds: readonly string[];
  readonly choicesWithoutConsequences: readonly string[];
  readonly consequencesWithoutChoices: readonly string[];
}

/**
 * Analyzes explicitly authored story links. This is advisory: unreachable
 * content may be optional, and the engine never chooses canon or outcomes.
 *
 * Route traversal follows reveals, precedes, leads-to and results-in edges.
 * alternative-to is treated as a symmetric route link. Other relationships
 * remain metadata and do not silently become navigation requirements.
 */
export function analyzeStoryRoutes(
  graph: PreparationGraph,
  startNodeIds: readonly string[],
  targetNodeIds: readonly string[],
): StoryRouteAnalysis {
  const nodes = new Map(graph.nodes.map((node) => [node.id, node]));
  const edgesByFrom = new Map<string, PreparationEdge[]>();
  const adjacency = new Map<string, Array<{ nodeId: string; edge: PreparationEdge }>>();
  for (const edge of graph.edges) {
    if (!nodes.has(edge.fromNodeId) || !nodes.has(edge.toNodeId)) continue;
    if (["reveals", "precedes", "leads-to", "results-in"].includes(edge.kind)) {
      add(edge.fromNodeId, { nodeId: edge.toNodeId, edge });
    } else if (edge.kind === "alternative-to") {
      add(edge.fromNodeId, { nodeId: edge.toNodeId, edge });
      add(edge.toNodeId, { nodeId: edge.fromNodeId, edge });
    }
    if (edge.kind === "offers-choice" || edge.kind === "results-in") {
      const list = edgesByFrom.get(edge.fromNodeId) ?? [];
      list.push(edge);
      edgesByFrom.set(edge.fromNodeId, list);
    }
  }

  function add(from: string, item: { nodeId: string; edge: PreparationEdge }): void {
    const list = adjacency.get(from) ?? [];
    list.push(item);
    adjacency.set(from, list);
  }

  const routes: StoryRoute[] = [];
  const unreachableTargetNodeIds: string[] = [];
  for (const targetId of targetNodeIds) {
    if (!nodes.has(targetId)) {
      unreachableTargetNodeIds.push(targetId);
      continue;
    }
    let found: StoryRoute | undefined;
    for (const startId of startNodeIds) {
      if (!nodes.has(startId)) continue;
      const queue: Array<{ id: string; nodeIds: string[]; edgeIds: string[] }> =
        [{ id: startId, nodeIds: [startId], edgeIds: [] }];
      const visited = new Set<string>([startId]);
      for (let cursor = 0; cursor < queue.length && !found; cursor++) {
        const current = queue[cursor];
        if (current.id === targetId) {
          found = { targetNodeId: targetId, nodeIds: current.nodeIds, edgeIds: current.edgeIds };
          break;
        }
        for (const next of adjacency.get(current.id) ?? []) {
          if (visited.has(next.nodeId)) continue;
          visited.add(next.nodeId);
          queue.push({
            id: next.nodeId,
            nodeIds: [...current.nodeIds, next.nodeId],
            edgeIds: [...current.edgeIds, next.edge.id],
          });
        }
      }
      if (found) break;
    }
    if (found) routes.push(found);
    else unreachableTargetNodeIds.push(targetId);
  }

  const choices = graph.nodes.filter((node) => node.type === "player-prompt" || node.title.trim().length > 0 && node.type === "other" && node.body?.includes("[choice]"));
  const choiceIds = new Set(choices.map((node) => node.id));
  const consequenceIds = new Set(graph.nodes.filter((node) => node.type === "beat" || node.type === "scene" || node.type === "other").map((node) => node.id));
  const choicesWithoutConsequences = [...choiceIds].filter((id) =>
    !(edgesByFrom.get(id) ?? []).some((edge) => edge.kind === "results-in" && consequenceIds.has(edge.toNodeId)));
  const consequencesWithoutChoices = [...consequenceIds].filter((id) =>
    !graph.edges.some((edge) => edge.kind === "results-in" && edge.toNodeId === id && choiceIds.has(edge.fromNodeId)));

  return { routes, unreachableTargetNodeIds, choicesWithoutConsequences, consequencesWithoutChoices };
}

export function getStoryNode(graph: PreparationGraph, nodeId: string): PreparationNode | undefined {
  return graph.nodes.find((node) => node.id === nodeId);
}
