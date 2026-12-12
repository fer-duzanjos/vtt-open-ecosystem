export type DeathState = "dying" | "stable" | "dead" | "conscious";

export interface DeathSavingThrowState {
  readonly successes: number;
  readonly failures: number;
  readonly state: DeathState;
}

export interface DeathSavingThrowResult {
  readonly state: DeathSavingThrowState;
  readonly outcome: "success" | "failure" | "critical-success" | "critical-failure";
  readonly regainedHitPoints: number;
}

export function resolveDeathSavingThrow(
  current: DeathSavingThrowState,
  roll: number,
): DeathSavingThrowResult {
  validateDeathState(current);
  if (current.state !== "dying") {
    throw new RangeError("Death saving throws can only be resolved while dying.");
  }
  if (!Number.isSafeInteger(roll) || roll < 1 || roll > 20) {
    throw new RangeError("Death saving throw must be an integer from 1 to 20.");
  }

  if (roll === 20) {
    return {
      state: { successes: 0, failures: 0, state: "conscious" },
      outcome: "critical-success",
      regainedHitPoints: 1,
    };
  }

  const failureIncrease = roll === 1 ? 2 : roll < 10 ? 1 : 0;
  const successIncrease = roll >= 10 ? 1 : 0;
  const successes = Math.min(3, current.successes + successIncrease);
  const failures = Math.min(3, current.failures + failureIncrease);
  const state: DeathState = failures >= 3 ? "dead" : successes >= 3 ? "stable" : "dying";

  return {
    state: { successes, failures, state },
    outcome: roll === 1 ? "critical-failure" : roll < 10 ? "failure" : "success",
    regainedHitPoints: 0,
  };
}

export function recordDamageWhileDying(
  current: DeathSavingThrowState,
  critical: boolean,
): DeathSavingThrowState {
  validateDeathState(current);
  if (current.state !== "dying") {
    throw new RangeError("Damage death-save failures apply only while dying.");
  }
  const failures = Math.min(3, current.failures + (critical ? 2 : 1));
  return {
    successes: current.successes,
    failures,
    state: failures >= 3 ? "dead" : "dying",
  };
}

function validateDeathState(state: DeathSavingThrowState): void {
  if (!Number.isSafeInteger(state.successes) || state.successes < 0 || state.successes > 3) {
    throw new RangeError("Death save successes must be an integer from zero to three.");
  }
  if (!Number.isSafeInteger(state.failures) || state.failures < 0 || state.failures > 3) {
    throw new RangeError("Death save failures must be an integer from zero to three.");
  }
  if (!["dying", "stable", "dead", "conscious"].includes(state.state)) {
    throw new RangeError("Invalid death state.");
  }
  if ((state.state === "dead" && state.failures !== 3) ||
      (state.state === "stable" && state.successes !== 3 && state.failures !== 0) ||\n      (state.state === "conscious" && (state.successes !== 0 || state.failures !== 0)) ||\n      (state.state === "dying" && (state.successes === 3 || state.failures === 3))) {
    throw new RangeError("Death state is inconsistent with death saving throw counters.");
  }
}
