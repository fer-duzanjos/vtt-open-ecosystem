export type ResourceRecovery =
  | "short-rest"
  | "long-rest"
  | "short-or-long-rest"
  | "turn-start"
  | "manual";

export interface ResourcePool {
  readonly id: string;
  readonly name: string;
  readonly current: number;
  readonly maximum: number;
  readonly recovery: ResourceRecovery;
}

export interface ResourceState {
  readonly ownerId: string;
  readonly pools: readonly ResourcePool[];
  readonly revision: number;
}

export function createResourceState(
  ownerId: string,
  pools: readonly ResourcePool[],
): ResourceState {
  if (!ownerId.trim()) throw new RangeError("Resource owner id is required.");
  const ids = new Set<string>();
  for (const pool of pools) {
    validatePool(pool);
    if (ids.has(pool.id)) throw new RangeError("Resource pool ids must be unique.");
    ids.add(pool.id);
  }
  return { ownerId, pools: pools.map((pool) => ({ ...pool })), revision: 1 };
}

export function spendResource(
  state: ResourceState,
  poolId: string,
  amount: number,
  expectedRevision: number,
): ResourceState {
  assertRevision(state, expectedRevision);
  if (!Number.isSafeInteger(amount) || amount <= 0) {
    throw new RangeError("Resource spend must be a positive integer.");
  }
  const pool = requirePool(state, poolId);
  if (pool.current < amount) throw new RangeError("Insufficient resource points.");
  return replacePool(state, { ...pool, current: pool.current - amount });
}

export function recoverResource(
  state: ResourceState,
  poolId: string,
  amount: number | "all",
  recovery: ResourceRecovery,
  expectedRevision: number,
): ResourceState {
  assertRevision(state, expectedRevision);
  const pool = requirePool(state, poolId);
  if (pool.recovery !== recovery) {
    throw new RangeError("This recovery method is not valid for the resource pool.");
  }
  if (amount !== "all" && (!Number.isSafeInteger(amount) || amount <= 0)) {
    throw new RangeError("Resource recovery must be a positive integer or all.");
  }
  const recovered = amount === "all" ? pool.maximum : pool.current + amount;
  return replacePool(state, { ...pool, current: Math.min(pool.maximum, recovered) });
}

export function setResourceMaximum(
  state: ResourceState,
  poolId: string,
  maximum: number,
  expectedRevision: number,
): ResourceState {
  assertRevision(state, expectedRevision);
  if (!Number.isSafeInteger(maximum) || maximum < 0) {
    throw new RangeError("Resource maximum must be a non-negative integer.");
  }
  const pool = requirePool(state, poolId);
  return replacePool(state, { ...pool, maximum, current: Math.min(pool.current, maximum) });
}

function validatePool(pool: ResourcePool): void {
  if (!pool.id.trim() || !pool.name.trim()) throw new RangeError("Resource pool id and name are required.");
  if (!Number.isSafeInteger(pool.maximum) || pool.maximum < 0 ||
      !Number.isSafeInteger(pool.current) || pool.current < 0 || pool.current > pool.maximum) {
    throw new RangeError("Resource pool values must be valid integers within the maximum.");
  }
}

function requirePool(state: ResourceState, poolId: string): ResourcePool {
  const pool = state.pools.find((item) => item.id === poolId);
  if (!pool) throw new RangeError("Resource pool was not found.");
  return pool;
}

function replacePool(state: ResourceState, updated: ResourcePool): ResourceState {
  return {
    ...state,
    pools: state.pools.map((pool) => pool.id === updated.id ? updated : pool),
    revision: state.revision + 1,
  };
}

function assertRevision(state: ResourceState, expectedRevision: number): void {
  if (!Number.isSafeInteger(expectedRevision) || expectedRevision !== state.revision) {
    throw new RangeError("Resource state revision conflict.");
  }
}
