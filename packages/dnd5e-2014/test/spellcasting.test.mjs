import test from "node:test";
import assert from "node:assert/strict";
import { resolveSpellCast, validateSpellcastingState } from "../dist/index.js";

const base = {
  canCastSpells: true,
  spells: [
    { spellId: "guidance", name: "Guidance", spellLevel: 0, access: "known" },
    { spellId: "healing-word", name: "Healing Word", spellLevel: 1, access: "prepared" },
    { spellId: "cure-wounds", name: "Cure Wounds", spellLevel: 1, access: "spellbook" },
  ],
  slotPools: [
    { id: "slot-1", kind: "spell-slot", slotLevel: 1, current: 0, maximum: 4 },
    { id: "slot-2", kind: "spell-slot", slotLevel: 2, current: 2, maximum: 2 },
  ],
  cantripsKnown: ["guidance"],
};

test("distinguishes cantrips from slot-consuming spells", () => {
  const result = resolveSpellCast({ state: base, spellId: "guidance" });
  assert.equal(result.status, "available");
  assert.deepEqual(result.eligibleSlotLevels, []);
});

test("distinguishes prepared spells from spells merely in a spellbook", () => {
  assert.equal(resolveSpellCast({ state: base, spellId: "healing-word" }).status, "available");
  assert.equal(resolveSpellCast({ state: base, spellId: "cure-wounds" }).status, "not-prepared");
});

test("allows a higher-level slot to cast a lower-level spell", () => {
  const result = resolveSpellCast({ state: base, spellId: "healing-word" });
  assert.deepEqual(result.eligibleSlotLevels, [2]);
});

test("distinguishes depleted slots from absent eligible slots", () => {
  const state = { ...base, slotPools: [{ id: "slot-1", kind: "spell-slot", slotLevel: 1, current: 0, maximum: 4 }] };
  assert.equal(resolveSpellCast({ state, spellId: "healing-word" }).status, "slots-depleted");
});

test("prevents casting when character state disallows spellcasting", () => {
  const state = { ...base, canCastSpells: false };
  assert.equal(resolveSpellCast({ state, spellId: "healing-word" }).status, "spellcasting-unavailable");
});

test("rejects invalid slot pool values", () => {
  assert.throws(() => validateSpellcastingState({ ...base, slotPools: [{ id: "bad", kind: "spell-slot", slotLevel: 0, current: 1, maximum: 1 }] }));
});


test("supports a distinct Pact Magic resource pool", () => {
  const state = {
    canCastSpells: true,
    spells: [{ spellId: "hex", name: "Hex", spellLevel: 1, access: "known" }],
    slotPools: [{ id: "pact-2", kind: "pact-magic", slotLevel: 2, current: 2, maximum: 2 }],
  };
  const result = resolveSpellCast({ state, spellId: "hex" });
  assert.equal(result.status, "available");
  assert.deepEqual(result.eligibleSlotLevels, [2]);
  assert.deepEqual(result.eligiblePoolIds, ["pact-2"]);
});

test("supports always-prepared spells without treating spellbook entries as prepared", () => {
  const state = {
    canCastSpells: true,
    spells: [{ spellId: "bless", name: "Bless", spellLevel: 1, access: "always-prepared" }],
    slotPools: [{ id: "slot-1", kind: "spell-slot", slotLevel: 1, current: 1, maximum: 1 }],
  };
  assert.equal(resolveSpellCast({ state, spellId: "bless" }).status, "available");
});
