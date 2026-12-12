import type { PreparationGraph } from "./index.js";
import { createEncounterPlan, type EncounterPlan } from "./encounters.js";

export interface SessionPreparationBundle {
  readonly graph: PreparationGraph;
  readonly encounters: readonly EncounterPlan[];
}

/**
 * Joins encounter plans to the preparation outline without duplicating NPC,
 * creature, location, or clue records. Those remain preparation nodes connected
 * to the encounter node with ordinary PreparationEdges.
 */
export function createSessionPreparationBundle(
  graph: PreparationGraph,
  encounterInputs: readonly EncounterPlan[],
): SessionPreparationBundle {
  const encounters = encounterInputs.map((input) => createEncounterPlan(input));
  const ids = new Set<string>();
  const nodes = new Map(graph.nodes.map((node) => [node.id, node]));

  for (const encounter of encounters) {
    if (ids.has(encounter.id)) throw new RangeError("Encounter plan ids must be unique within a preparation bundle.");
    ids.add(encounter.id);
    if (encounter.preparationId !== graph.preparation.id) {
      throw new RangeError("Encounter plan belongs to a different preparation.");
    }
    if (!encounter.preparationNodeId) {
      throw new RangeError("Encounter plan must link to an encounter node in the preparation outline.");
    }
    const encounterNode = nodes.get(encounter.preparationNodeId);
    if (!encounterNode || encounterNode.type !== "encounter") {
      throw new RangeError("Encounter plan must reference an existing node of type encounter.");
    }
    for (const combatant of encounter.combatants) {
      if (combatant.sourceNodeId && !nodes.has(combatant.sourceNodeId)) {
        throw new RangeError("Encounter combatant references a node outside this preparation.");
      }
    }
  }

  return { graph, encounters };
}
