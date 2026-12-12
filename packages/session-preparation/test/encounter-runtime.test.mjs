import test from "node:test";
import assert from "node:assert/strict";
import { createEncounterPlan } from "../dist/encounters.js";
import {
  createEncounterRuntimeState,
  startEncounter,
  advanceEncounterRound,
  recordEncounterEnvironmentEvent,
  completeEncounterObjective,
  activateEncounterPhase,
  fireEncounterTrigger,
  resolveEncounter,
} from "../dist/encounter-runtime.js";

function plan() {
  return createEncounterPlan({
    id: "enc-1", preparationId: "prep-1", title: "Ritual", status: "ready",
    combatants: [{ id: "boss", label: "Boss", role: "hostile" }],
    objectives: [{ id: "rescue", kind: "protect-ally", description: "Rescue the captive", optional: false, successCondition: "Captive is safe" }],
    triggers: [{ id: "ritual", kind: "gm-declared", description: "GM declares ritual unstable", targetPhaseId: "final" }],
    phases: [{ id: "final", name: "Final phase", entryCondition: "Ritual destabilizes", triggerIds: ["ritual"], objectiveIds: ["rescue"] }],
    environmentEvents: [{ id: "pulse", timing: "round-start", description: "The orbs pulse." }],
  });
}
const stamp = "2026-12-12T12:00:00.000Z";
const evt = (id) => ({ id, occurredAt: stamp });

test("starts an encounter and appends an immutable event", () => {
  const p = plan();
  const initial = createEncounterRuntimeState(p);
  const started = startEncounter(p, initial, 0, evt("e1"));
  assert.equal(started.status, "active");
  assert.equal(started.currentRound, 1);
  assert.equal(started.revision, 1);
  assert.equal(initial.eventLog.length, 0);
});

test("tracks objectives without automatically declaring victory", () => {
  const p = plan();
  let state = startEncounter(p, createEncounterRuntimeState(p), 0, evt("e1"));
  state = completeEncounterObjective(p, state, "rescue", 1, evt("e2"));
  assert.deepEqual(state.completedObjectiveIds, ["rescue"]);
  assert.equal(state.status, "active");
  assert.throws(() => completeEncounterObjective(p, state, "rescue", 2, evt("e3")), /already completed/);
});

test("tracks phases and triggers as explicit GM actions", () => {
  const p = plan();
  let state = startEncounter(p, createEncounterRuntimeState(p), 0, evt("e1"));
  state = fireEncounterTrigger(p, state, "ritual", 1, evt("e2"));
  state = activateEncounterPhase(p, state, "final", 2, evt("e3"));
  assert.equal(state.activePhaseId, "final");
  assert.deepEqual(state.firedTriggerIds, ["ritual"]);
  assert.throws(() => fireEncounterTrigger(p, state, "ritual", 3, evt("e4")), /already fired/);
});

test("requires explicit resolution and preserves the reason", () => {
  const p = plan();
  const started = startEncounter(p, createEncounterRuntimeState(p), 0, evt("e1"));
  const resolved = resolveEncounter(p, started, "victory", "The captive escaped safely.", 1, evt("e2"));
  assert.equal(resolved.status, "victory");
  assert.equal(resolved.resolutionReason, "The captive escaped safely.");
  assert.throws(() => completeEncounterObjective(p, resolved, "rescue", 2, evt("e3")), /must be active/);
});

test("rejects stale revisions and runtime state from another encounter", () => {
  const p = plan();
  const started = startEncounter(p, createEncounterRuntimeState(p), 0, evt("e1"));
  assert.throws(() => completeEncounterObjective(p, started, "rescue", 0, evt("e2")), /revision conflict/);
  assert.throws(() => startEncounter({ ...p, id: "other" }, started, 1, evt("e3")), /different encounter/);
});

test("advances rounds explicitly and records scheduled environment events", () => {
  const p = plan();
  const started = startEncounter(p, createEncounterRuntimeState(p), 0, evt("e1"));
  const nextRound = advanceEncounterRound(p, started, 1, evt("e2"));
  assert.equal(nextRound.currentRound, 2);
  assert.throws(() => recordEncounterEnvironmentEvent(p, nextRound, "missing", 2, evt("e3")), /not found/);
  const recorded = recordEncounterEnvironmentEvent(p, nextRound, "pulse", 2, evt("e4"));
  assert.equal(recorded.eventLog.at(-1).kind, "environment-event-recorded");
  assert.equal(recorded.eventLog.at(-1).recordId, "pulse");
  assert.throws(() => recordEncounterEnvironmentEvent(p, recorded, "pulse", 3, evt("e5")), /already been recorded/);
});
