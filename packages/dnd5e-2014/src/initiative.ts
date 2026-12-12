export interface InitiativeCombatant {
  readonly id: string;
  readonly initiative: number;
  readonly tieBreaker?: number;
}

export interface InitiativeGroup {
  readonly initiative: number;
  readonly combatants: readonly InitiativeCombatant[];
}

/**
 * Groups combatants by initiative, highest first. Tied combatants remain a group
 * so the table can resolve ties using the applicable rules and GM adjudication.
 */
export function groupInitiative(
  combatants: readonly InitiativeCombatant[],
): readonly InitiativeGroup[] {
  const ids = new Set<string>();
  const groups = new Map<number, InitiativeCombatant[]>();

  for (const combatant of combatants) {
    if (!combatant.id.trim()) throw new RangeError("Combatant id is required.");
    if (ids.has(combatant.id)) throw new RangeError("Combatant ids must be unique.");
    if (!Number.isSafeInteger(combatant.initiative)) {
      throw new RangeError("Initiative must be an integer.");
    }
    if (combatant.tieBreaker !== undefined && !Number.isSafeInteger(combatant.tieBreaker)) {
      throw new RangeError("Tie breaker must be an integer when provided.");
    }
    ids.add(combatant.id);
    const group = groups.get(combatant.initiative) ?? [];
    group.push(combatant);
    groups.set(combatant.initiative, group);
  }

  return [...groups.entries()]
    .sort(([a], [b]) => b - a)
    .map(([initiative, entries]) => ({
      initiative,
      combatants: [...entries].sort((a, b) => (b.tieBreaker ?? 0) - (a.tieBreaker ?? 0)),
    }));
}
