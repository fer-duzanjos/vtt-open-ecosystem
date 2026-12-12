import test from "node:test";
import assert from "node:assert/strict";
import { createEncounterPlan } from "../dist/encounters.js";

function fixture() {
  return {
    id: "enc-1", preparationId: "prep-1", title: "The Shaman and the Orbs", status: "draft",
    combatants: [{ id: "shaman", label: "Shaman", role: "hostile" }, { id: "orbs", label: "Orb cluster", role: "hazard" }],
    objectives: [{ id: "protect", kind: "protect-ally", description: "Keep the captive alive", optional: false, successCondition: "Captive survives the encounter" }],
    triggers: [
      { id: "shaman-wounded", kind: "combatant-hp-at-or-below", description: "Shaman is badly wounded", sourceCombatantId: "shaman", threshold: 10, targetPhaseId: "phase-2" },
      { id: "round-three", kind: "round-number", description: "Third round begins", round: 3 },
    ],
    phases: [{ id: "phase-2", name: "Unstable ritual", entryCondition: "Shaman reaches 10 HP or fewer", triggerIds: ["shaman-wounded"], objectiveIds: ["protect"] }],
    environmentEvents: [
      { id: "pulse", timing: "initiative-count", initiativeCount: 20, description: "The orbs pulse with energy." },
      { id: "surge", timing: "triggered", triggerId: "round-three", description: "The chamber floods with light." },
      { id: "phase-start", timing: "phase-entry", phaseId: "phase-2", description: "The ritual destabilizes." },
    ],
  };
}

test("creates a structured encounter with phases, objectives and environment events", () => {
  const encounter = createEncounterPlan(fixture());
  assert.equal(encounter.phases.length, 1);
  assert.equal(encounter.objectives[0].kind, "protect-ally");
  assert.equal(encounter.environmentEvents[0].initiativeCount, 20);
});

test("requires combatant and threshold for HP triggers", () => {
  const input = fixture();
  input.triggers[0].sourceCombatantId = undefined;
  assert.throws(() => createEncounterPlan(input), /HP threshold triggers require/);
});

test("validates phase trigger and objective references", () => {
  const input = fixture();
  input.phases[0].objectiveIds = ["missing"];
  assert.throws(() => createEncounterPlan(input), /unknown trigger or objective/);
});

test("initiative-count events require positive integer counts without assuming a ruleset scale", () => {
  const input = fixture();
  input.environmentEvents[0].initiativeCount = 0;
  assert.throws(() => createEncounterPlan(input), /positive integer/);
  const largeScale = fixture();
  largeScale.environmentEvents[0].initiativeCount = 100;
  assert.equal(createEncounterPlan(largeScale).environmentEvents[0].initiativeCount, 100);
});

test("triggered and phase events require valid references", () => {
  const input = fixture();
  input.environmentEvents[1].triggerId = "missing";
  assert.throws(() => createEncounterPlan(input), /unknown trigger/);
  const phase = fixture();
  phase.environmentEvents[2].phaseId = undefined;
  assert.throws(() => createEncounterPlan(phase), /must reference a phase/);
});

test("rejects duplicate encounter record ids", () => {
  const input = fixture();
  input.objectives.push({ ...input.objectives[0] });
  assert.throws(() => createEncounterPlan(input), /ids must be unique/);
});
