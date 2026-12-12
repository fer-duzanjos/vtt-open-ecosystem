export type SpellAccess = "known" | "prepared" | "spellbook" | "always-prepared";
export type SpellcastingResourceKind = "spell-slot" | "pact-magic";

export interface CharacterSpellEntry {
  readonly spellId: string;
  readonly name: string;
  readonly spellLevel: number;
  readonly access: SpellAccess;
  readonly ritual?: boolean;
}

export interface SpellSlotPool {
  readonly id: string;
  readonly kind: SpellcastingResourceKind;
  readonly slotLevel: number;
  readonly current: number;
  readonly maximum: number;
}

export interface CharacterSpellcastingState {
  readonly spells: readonly CharacterSpellEntry[];
  readonly slotPools: readonly SpellSlotPool[];
  readonly canCastSpells: boolean;
  readonly cantripsKnown?: readonly string[];
}

export type SpellCastStatus =
  | "available"
  | "not-accessible"
  | "not-prepared"
  | "no-eligible-slot"
  | "slots-depleted"
  | "spellcasting-unavailable"
  | "invalid-spell";

export interface SpellCastResolution {
  readonly spellId: string;
  readonly status: SpellCastStatus;
  readonly eligibleSlotLevels: readonly number[];
  readonly eligiblePoolIds: readonly string[];
  readonly reason?: string;
}

export function validateSpellcastingState(state: CharacterSpellcastingState): void {
  const spellIds = new Set<string>();
  for (const spell of state.spells) {
    if (!spell.spellId.trim() || !spell.name.trim() || spellIds.has(spell.spellId)) {
      throw new RangeError("Spell ids and names must be non-empty and spell ids unique.");
    }
    spellIds.add(spell.spellId);
    if (!Number.isSafeInteger(spell.spellLevel) || spell.spellLevel < 0 || spell.spellLevel > 9) {
      throw new RangeError("Spell level must be an integer between 0 and 9.");
    }
    if (spell.spellLevel === 0 && spell.access === "spellbook") {
      // Cantrips can be recorded in a spellbook, but they are still not prepared automatically.
      continue;
    }
  }
  const poolIds = new Set<string>();
  for (const pool of state.slotPools) {
    if (!pool.id.trim() || poolIds.has(pool.id)) throw new RangeError("Spell slot pool ids must be non-empty and unique.");
    poolIds.add(pool.id);
    if (!Number.isSafeInteger(pool.slotLevel) || pool.slotLevel < 1 || pool.slotLevel > 9 ||
        !Number.isSafeInteger(pool.maximum) || pool.maximum < 0 ||
        !Number.isSafeInteger(pool.current) || pool.current < 0 || pool.current > pool.maximum) {
      throw new RangeError("Spell slot pool values must be valid integers within supported limits.");
    }
  }
  if (state.cantripsKnown && new Set(state.cantripsKnown).size !== state.cantripsKnown.length) {
    throw new RangeError("Known cantrip ids must be unique.");
  }
}

export function resolveSpellCast(input: {
  readonly state: CharacterSpellcastingState;
  readonly spellId: string;
  readonly selectedPoolId?: string;
}): SpellCastResolution {
  validateSpellcastingState(input.state);
  const spell = input.state.spells.find((entry) => entry.spellId === input.spellId);
  if (!spell) {
    return { spellId: input.spellId, status: "not-accessible", eligibleSlotLevels: [], eligiblePoolIds: [], reason: "This spell is not in the character's recorded spell access." };
  }
  if (spell.spellLevel === 0) {
    const known = input.state.cantripsKnown?.includes(spell.spellId) ?? spell.access !== "spellbook";
    return known
      ? { spellId: spell.spellId, status: input.state.canCastSpells ? "available" : "spellcasting-unavailable", eligibleSlotLevels: [], eligiblePoolIds: [], reason: input.state.canCastSpells ? undefined : "The character cannot currently cast spells." }
      : { spellId: spell.spellId, status: "not-accessible", eligibleSlotLevels: [], eligiblePoolIds: [], reason: "This cantrip is not recorded as known." };
  }
  if (!input.state.canCastSpells) {
    return { spellId: spell.spellId, status: "spellcasting-unavailable", eligibleSlotLevels: [], eligiblePoolIds: [], reason: "The character cannot currently cast spells." };
  }
  if (spell.access === "spellbook") {
    return { spellId: spell.spellId, status: "not-prepared", eligibleSlotLevels: [], eligiblePoolIds: [], reason: "The spell is in the spellbook but is not prepared." };
  }
  const pools = input.state.slotPools.filter((pool) => pool.slotLevel >= spell.spellLevel);
  const eligible = pools.filter((pool) => pool.current > 0);
  if (input.selectedPoolId) {
    const selected = pools.find((pool) => pool.id === input.selectedPoolId);
    if (!selected) {
      return { spellId: spell.spellId, status: "no-eligible-slot", eligibleSlotLevels: [], eligiblePoolIds: [], reason: "The selected resource pool cannot cast this spell at its current level." };
    }
    if (selected.current === 0) {
      return { spellId: spell.spellId, status: "slots-depleted", eligibleSlotLevels: [selected.slotLevel], eligiblePoolIds: [selected.id], reason: "The selected spell slot pool is depleted." };
    }
    return { spellId: spell.spellId, status: "available", eligibleSlotLevels: [selected.slotLevel], eligiblePoolIds: [selected.id] };
  }
  if (eligible.length > 0) {
    return { spellId: spell.spellId, status: "available", eligibleSlotLevels: [...new Set(eligible.map((pool) => pool.slotLevel))].sort((a, b) => a - b), eligiblePoolIds: eligible.map((pool) => pool.id) };
  }
  if (pools.length > 0) {
    return { spellId: spell.spellId, status: "slots-depleted", eligibleSlotLevels: [...new Set(pools.map((pool) => pool.slotLevel))].sort((a, b) => a - b), eligiblePoolIds: pools.map((pool) => pool.id), reason: "The character has eligible spell slots, but all are depleted." };
  }
  return { spellId: spell.spellId, status: "no-eligible-slot", eligibleSlotLevels: [], eligiblePoolIds: [], reason: "The character has no recorded slot pool of a sufficient level." };
}
