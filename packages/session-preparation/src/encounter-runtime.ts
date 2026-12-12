import type { EncounterPlan } from "./encounters.js";

export type EncounterRuntimeStatus = "not-started" | "active" | "victory" | "defeat" | "abandoned";
export type EncounterResolution = "victory" | "defeat" | "abandoned";
export type EncounterRuntimeEventKind = "started" | "round-advanced" | "objective-completed" | "phase-activated" | "trigger-fired" | "environment-event-recorded" | "resolved";

export interface EncounterRuntimeEvent {
  readonly id: string;
  readonly kind: EncounterRuntimeEventKind;
  readonly occurredAt: string;
  readonly description: string;
  readonly recordId?: string;
}

export interface EncounterRuntimeState {
  readonly encounterId: string;
  readonly revision: number;
  readonly status: EncounterRuntimeStatus;
  readonly currentRound: number;
  readonly activePhaseId?: string;
  readonly completedObjectiveIds: readonly string[];
  readonly completedPhaseIds: readonly string[];
  readonly firedTriggerIds: readonly string[];
  readonly eventLog: readonly EncounterRuntimeEvent[];
  readonly resolutionReason?: string;
}

export function createEncounterRuntimeState(plan: EncounterPlan): EncounterRuntimeState {
  return {
    encounterId: plan.id,
    revision: 0,
    status: "not-started",
    currentRound: 0,
    completedObjectiveIds: [],
    completedPhaseIds: [],
    firedTriggerIds: [],
    eventLog: [],
  };
}

export function startEncounter(
  plan: EncounterPlan,
  state: EncounterRuntimeState,
  expectedRevision: number,
  event: { readonly id: string; readonly occurredAt: string; readonly description?: string },
): EncounterRuntimeState {
  assertCurrent(plan, state, expectedRevision);
  if (state.status !== "not-started") throw new RangeError("Only a not-started encounter can be started.");
  return append(state, {
    id: event.id, kind: "started", occurredAt: event.occurredAt,
    description: event.description ?? "Encounter started.",
  }, { status: "active", currentRound: 1 });
}

export function advanceEncounterRound(
  plan: EncounterPlan,
  state: EncounterRuntimeState,
  expectedRevision: number,
  event: { readonly id: string; readonly occurredAt: string; readonly description?: string },
): EncounterRuntimeState {
  assertCurrent(plan, state, expectedRevision);
  assertActive(state);
  return append(state, {
    id: event.id, kind: "round-advanced", occurredAt: event.occurredAt,
    description: event.description ?? "Round advanced.",
  }, { currentRound: state.currentRound + 1 });
}

export function recordEncounterEnvironmentEvent(
  plan: EncounterPlan,
  state: EncounterRuntimeState,
  environmentEventId: string,
  expectedRevision: number,
  event: { readonly id: string; readonly occurredAt: string; readonly description?: string },
): EncounterRuntimeState {
  assertCurrent(plan, state, expectedRevision);
  assertActive(state);
  const planned = plan.environmentEvents.find((item) => item.id === environmentEventId);
  if (!planned) throw new RangeError("Encounter environment event was not found.");
  if (planned.triggerId && !state.firedTriggerIds.includes(planned.triggerId)) {
    throw new RangeError("Environment event trigger has not fired.");
  }
  if (planned.phaseId && planned.timing === "phase-entry" && state.activePhaseId !== planned.phaseId) {
    throw new RangeError("Environment event phase is not active.");
  }
  if (planned.phaseId && planned.timing === "phase-exit" && !state.completedPhaseIds.includes(planned.phaseId)) {
    throw new RangeError("Environment event phase has not been completed.");
  }
  if (state.eventLog.some((item) => item.recordId === environmentEventId && item.kind === "environment-event-recorded")) {
    throw new RangeError("Encounter environment event has already been recorded.");
  }
  return append(state, {
    id: event.id, kind: "environment-event-recorded", occurredAt: event.occurredAt,
    description: event.description ?? planned.description, recordId: environmentEventId,
  }, {});
}

export function completeEncounterObjective(
  plan: EncounterPlan,
  state: EncounterRuntimeState,
  objectiveId: string,
  expectedRevision: number,
  event: { readonly id: string; readonly occurredAt: string; readonly description?: string },
): EncounterRuntimeState {
  assertCurrent(plan, state, expectedRevision);
  assertActive(state);
  if (!plan.objectives.some((objective) => objective.id === objectiveId)) throw new RangeError("Encounter objective was not found.");
  if (state.completedObjectiveIds.includes(objectiveId)) throw new RangeError("Encounter objective is already completed.");
  return append(state, {
    id: event.id, kind: "objective-completed", occurredAt: event.occurredAt,
    description: event.description ?? "Objective completed.", recordId: objectiveId,
  }, { completedObjectiveIds: [...state.completedObjectiveIds, objectiveId] });
}

export function activateEncounterPhase(
  plan: EncounterPlan,
  state: EncounterRuntimeState,
  phaseId: string,
  expectedRevision: number,
  event: { readonly id: string; readonly occurredAt: string; readonly description?: string },
): EncounterRuntimeState {
  assertCurrent(plan, state, expectedRevision);
  assertActive(state);
  if (!plan.phases.some((phase) => phase.id === phaseId)) throw new RangeError("Encounter phase was not found.");
  if (state.activePhaseId === phaseId || state.completedPhaseIds.includes(phaseId)) throw new RangeError("Encounter phase is already active or completed.");
  const completedPhaseIds = state.activePhaseId
    ? [...state.completedPhaseIds, state.activePhaseId]
    : [...state.completedPhaseIds];
  return append(state, {
    id: event.id, kind: "phase-activated", occurredAt: event.occurredAt,
    description: event.description ?? "Encounter phase activated.", recordId: phaseId,
  }, { activePhaseId: phaseId, completedPhaseIds });
}

export function fireEncounterTrigger(
  plan: EncounterPlan,
  state: EncounterRuntimeState,
  triggerId: string,
  expectedRevision: number,
  event: { readonly id: string; readonly occurredAt: string; readonly description?: string },
): EncounterRuntimeState {
  assertCurrent(plan, state, expectedRevision);
  assertActive(state);
  if (!plan.triggers.some((trigger) => trigger.id === triggerId)) throw new RangeError("Encounter trigger was not found.");
  if (state.firedTriggerIds.includes(triggerId)) throw new RangeError("Encounter trigger has already fired.");
  return append(state, {
    id: event.id, kind: "trigger-fired", occurredAt: event.occurredAt,
    description: event.description ?? "Encounter trigger fired.", recordId: triggerId,
  }, { firedTriggerIds: [...state.firedTriggerIds, triggerId] });
}

export function resolveEncounter(
  plan: EncounterPlan,
  state: EncounterRuntimeState,
  resolution: EncounterResolution,
  reason: string,
  expectedRevision: number,
  event: { readonly id: string; readonly occurredAt: string },
): EncounterRuntimeState {
  assertCurrent(plan, state, expectedRevision);
  assertActive(state);
  requireText(reason, "Resolution reason");
  return append(state, {
    id: event.id, kind: "resolved", occurredAt: event.occurredAt,
    description: reason,
  }, {
    status: resolution,
    activePhaseId: undefined,
    completedPhaseIds: state.activePhaseId
      ? [...state.completedPhaseIds, state.activePhaseId]
      : [...state.completedPhaseIds],
    resolutionReason: reason,
  });
}

function assertCurrent(plan: EncounterPlan, state: EncounterRuntimeState, expectedRevision: number): void {
  if (state.encounterId !== plan.id) throw new RangeError("Runtime state belongs to a different encounter.");
  if (state.revision !== expectedRevision) throw new RangeError("Encounter state revision conflict.");
  if (!Number.isInteger(expectedRevision) || expectedRevision < 0) throw new RangeError("Expected revision must be a non-negative integer.");
}
function assertActive(state: EncounterRuntimeState): void {
  if (state.status !== "active") throw new RangeError("Encounter must be active for this operation.");
}
function append(
  state: EncounterRuntimeState,
  event: EncounterRuntimeEvent,
  changes: Partial<Pick<EncounterRuntimeState, "status" | "currentRound" | "activePhaseId" | "completedObjectiveIds" | "completedPhaseIds" | "firedTriggerIds" | "resolutionReason">>,
): EncounterRuntimeState {
  requireText(event.id, "Runtime event id");
  requireText(event.occurredAt, "Runtime event timestamp");
  if (state.eventLog.some((item) => item.id === event.id)) throw new RangeError("Runtime event ids must be unique.");
  return {
    ...state,
    ...changes,
    revision: state.revision + 1,
    completedObjectiveIds: changes.completedObjectiveIds ? [...changes.completedObjectiveIds] : [...state.completedObjectiveIds],
    completedPhaseIds: changes.completedPhaseIds ? [...changes.completedPhaseIds] : [...state.completedPhaseIds],
    firedTriggerIds: changes.firedTriggerIds ? [...changes.firedTriggerIds] : [...state.firedTriggerIds],
    eventLog: [...state.eventLog, { ...event }],
  };
}
function requireText(value: string, label: string): void {
  if (typeof value !== "string" || !value.trim()) throw new RangeError(label + " is required.");
}
