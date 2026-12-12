export type EncounterPlanStatus = "draft" | "ready" | "archived";
export type EncounterObjectiveKind = "defeat-threat" | "protect-ally" | "escape" | "survive" | "reach-location" | "complete-task" | "negotiate" | "custom";
export type EncounterEventTiming = "round-start" | "round-end" | "initiative-count" | "phase-entry" | "phase-exit" | "triggered";
export type EncounterTriggerKind = "combatant-hp-at-or-below" | "combatant-defeated" | "combatant-enters-area" | "objective-progress" | "round-number" | "environment-state" | "gm-declared" | "custom";

export interface EncounterCombatantRef {
  readonly id: string;
  readonly label: string;
  readonly role: "hostile" | "ally" | "neutral" | "hazard";
  readonly sourceNodeId?: string;
  readonly notes?: string;
}

export interface EncounterObjective {
  readonly id: string;
  readonly kind: EncounterObjectiveKind;
  readonly description: string;
  readonly optional: boolean;
  readonly successCondition: string;
  readonly failureConsequence?: string;
}

export interface EncounterTrigger {
  readonly id: string;
  readonly kind: EncounterTriggerKind;
  readonly description: string;
  readonly sourceCombatantId?: string;
  readonly threshold?: number;
  readonly round?: number;
  readonly targetPhaseId?: string;
}

export interface EncounterEnvironmentEvent {
  readonly id: string;
  readonly timing: EncounterEventTiming;
  readonly description: string;
  readonly initiativeCount?: number;
  readonly triggerId?: string;
  readonly phaseId?: string;
}

export interface EncounterPhase {
  readonly id: string;
  readonly name: string;
  readonly entryCondition: string;
  readonly exitCondition?: string;
  readonly triggerIds: readonly string[];
  readonly objectiveIds: readonly string[];
  readonly gmNotes?: string;
}

export interface EncounterPlan {
  readonly id: string;
  readonly preparationId: string;
  readonly preparationNodeId?: string;
  readonly title: string;
  readonly status: EncounterPlanStatus;
  readonly combatants: readonly EncounterCombatantRef[];
  readonly objectives: readonly EncounterObjective[];
  readonly triggers: readonly EncounterTrigger[];
  readonly phases: readonly EncounterPhase[];
  readonly environmentEvents: readonly EncounterEnvironmentEvent[];
  readonly victorySummary?: string;
  readonly defeatSummary?: string;
}

export function createEncounterPlan(input: EncounterPlan): EncounterPlan {
  requireText(input.id, "Encounter id");
  requireText(input.preparationId, "Preparation id");
  requireText(input.title, "Encounter title");
  oneOf(input.status, ["draft", "ready", "archived"], "encounter status");
  const combatants = input.combatants.map((item) => ({ ...item }));
  const objectives = input.objectives.map((item) => ({ ...item }));
  const triggers = input.triggers.map((item) => ({ ...item }));
  const phases = input.phases.map((item) => ({
    ...item,
    triggerIds: [...item.triggerIds],
    objectiveIds: [...item.objectiveIds],
  }));
  const environmentEvents = input.environmentEvents.map((item) => ({ ...item }));
  const combatantIds = unique(combatants, "Combatant");
  const objectiveIds = unique(objectives, "Objective");
  const triggerIds = unique(triggers, "Trigger");
  const phaseIds = unique(phases, "Phase");
  unique(environmentEvents, "Environment event");

  for (const combatant of combatants) {
    requireText(combatant.label, "Combatant label");
    oneOf(combatant.role, ["hostile", "ally", "neutral", "hazard"], "combatant role");
  }
  for (const objective of objectives) {
    requireText(objective.description, "Objective description");
    requireText(objective.successCondition, "Objective success condition");
    oneOf(objective.kind, ["defeat-threat", "protect-ally", "escape", "survive", "reach-location", "complete-task", "negotiate", "custom"], "objective kind");
  }
  for (const trigger of triggers) {
    requireText(trigger.description, "Trigger description");
    oneOf(trigger.kind, ["combatant-hp-at-or-below", "combatant-defeated", "combatant-enters-area", "objective-progress", "round-number", "environment-state", "gm-declared", "custom"], "trigger kind");
    if (trigger.sourceCombatantId && !combatantIds.has(trigger.sourceCombatantId)) throw new RangeError("Trigger references an unknown combatant.");
    if (trigger.targetPhaseId && !phaseIds.has(trigger.targetPhaseId)) throw new RangeError("Trigger references an unknown phase.");
    if (trigger.threshold !== undefined && (!Number.isFinite(trigger.threshold) || trigger.threshold < 0)) throw new RangeError("Trigger threshold must be non-negative.");
    if (trigger.round !== undefined && (!Number.isInteger(trigger.round) || trigger.round < 1)) throw new RangeError("Trigger round must be a positive integer.");
    if (trigger.kind === "combatant-hp-at-or-below" && (!trigger.sourceCombatantId || trigger.threshold === undefined)) throw new RangeError("HP threshold triggers require a combatant and threshold.");
    if (trigger.kind === "round-number" && trigger.round === undefined) throw new RangeError("Round triggers require a round number.");
  }
  for (const phase of phases) {
    requireText(phase.name, "Phase name");
    requireText(phase.entryCondition, "Phase entry condition");
    if (phase.triggerIds.some((id) => !triggerIds.has(id)) || phase.objectiveIds.some((id) => !objectiveIds.has(id))) {
      throw new RangeError("Encounter phase references an unknown trigger or objective.");
    }
  }
  for (const event of environmentEvents) {
    requireText(event.description, "Environment event description");
    oneOf(event.timing, ["round-start", "round-end", "initiative-count", "phase-entry", "phase-exit", "triggered"], "event timing");
    if (event.timing === "initiative-count" &&
        (!Number.isInteger(event.initiativeCount) || event.initiativeCount! < 1)) {
      throw new RangeError("Initiative-count events require a positive integer count.");
    }
    if (event.timing !== "initiative-count" && event.initiativeCount !== undefined) throw new RangeError("Initiative count is only valid for initiative-count events.");
    if (event.triggerId && !triggerIds.has(event.triggerId)) throw new RangeError("Environment event references an unknown trigger.");
    if (event.phaseId && !phaseIds.has(event.phaseId)) throw new RangeError("Environment event references an unknown phase.");
    if ((event.timing === "triggered") !== !!event.triggerId) throw new RangeError("Triggered events must reference exactly one trigger.");
    if ((event.timing === "phase-entry" || event.timing === "phase-exit") && !event.phaseId) throw new RangeError("Phase events must reference a phase.");
  }

  return {
    ...input,
    combatants,
    objectives,
    triggers,
    phases,
    environmentEvents,
  };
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
