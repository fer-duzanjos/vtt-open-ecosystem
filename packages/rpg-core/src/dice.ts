export interface DiceRoll {
  readonly count: number;
  readonly sides: number;
  readonly results: readonly number[];
  readonly total: number;
}

/**
 * Roll a number of dice using an injectable random source.
 * Injecting the random source makes rules and UI tests deterministic.
 */
export function rollDice(
  count: number,
  sides: number,
  random: () => number = Math.random,
): DiceRoll {
  assertPositiveInteger(count, "count");
  assertPositiveInteger(sides, "sides");

  if (sides < 2) {
    throw new RangeError("sides must be at least 2.");
  }

  const results = Array.from({ length: count }, () => {
    const sample = random();

    if (!Number.isFinite(sample) || sample < 0 || sample >= 1) {
      throw new RangeError("random source must return a finite number in [0, 1).");
    }

    return Math.floor(sample * sides) + 1;
  });

  return {
    count,
    sides,
    results,
    total: results.reduce((sum, result) => sum + result, 0),
  };
}

function assertPositiveInteger(value: number, name: string): void {
  if (!Number.isSafeInteger(value) || value < 1) {
    throw new RangeError(`${name} must be a positive safe integer.`);
  }
}
