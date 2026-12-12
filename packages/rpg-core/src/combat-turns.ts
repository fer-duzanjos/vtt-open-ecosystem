export interface CombatantTurnEntry {
  readonly combatantId: string;
  readonly canTakeTurns?: boolean;
}

export interface CombatTurnState {
  readonly round: number;
  readonly activeIndex: number;
  readonly order: readonly CombatantTurnEntry[];
}

export function startCombat(
  orderedCombatantIds: readonly string[],
): CombatTurnState {
  if (orderedCombatantIds.length === 0) {
    throw new RangeError("Combat requires at least one combatant.");
  }
  const seen = new Set<string>();
  const order = orderedCombatantIds.map((combatantId) => {
    if (!combatantId.trim()) throw new RangeError("Combatant ids cannot be empty.");
    if (seen.has(combatantId)) throw new RangeError("Combatant ids must be unique.");
    seen.add(combatantId);
    return { combatantId, canTakeTurns: true };
  });
  return { round: 1, activeIndex: 0, order };
}

export function advanceCombatTurn(state: CombatTurnState): CombatTurnState {
  validateCombatState(state);
  if (state.order.every((entry) => entry.canTakeTurns === false)) {
    throw new RangeError("Combat has no combatants eligible to take a turn.");
  }

  for (let offset = 1; offset <= state.order.length; offset += 1) {
    const candidate = (state.activeIndex + offset) % state.order.length;
    if (state.order[candidate].canTakeTurns !== false) {
      const wrapped = candidate <= state.activeIndex;
      return {
        ...state,
        round: state.round + (wrapped ? 1 : 0),
        activeIndex: candidate,
      };
    }
  }
  throw new RangeError("No eligible combatant found.");
}

export function setCombatantTurnEligibility(
  state: CombatTurnState,
  combatantId: string,
  canTakeTurns: boolean,
): CombatTurnState {
  validateCombatState(state);
  if (!state.order.some((entry) => entry.combatantId === combatantId)) {
    throw new RangeError("Combatant is not part of this combat.");
  }
  const order = state.order.map((entry) =>
    entry.combatantId === combatantId ? { ...entry, canTakeTurns } : entry,
  );
  const next = { ...state, order };
  if (order.every((entry) => entry.canTakeTurns === false)) {
    throw new RangeError("At least one combatant must remain eligible.");
  }
  if (order[state.activeIndex].canTakeTurns === false) {
    return advanceCombatTurn(next);
  }
  return next;
}

function validateCombatState(state: CombatTurnState): void {
  if (!Number.isSafeInteger(state.round) || state.round < 1) {
    throw new RangeError("Combat round must be a positive integer.");
  }
  if (!Array.isArray(state.order) || state.order.length === 0) {
    throw new RangeError("Combat order cannot be empty.");
  }
  if (!Number.isSafeInteger(state.activeIndex) ||
      state.activeIndex < 0 || state.activeIndex >= state.order.length) {
    throw new RangeError("Active combatant index is out of range.");
  }
  const ids = state.order.map((entry) => entry.combatantId);
  if (ids.some((id) => !id.trim()) || new Set(ids).size !== ids.length) {
    throw new RangeError("Combatant ids must be non-empty and unique.");
  }
}
