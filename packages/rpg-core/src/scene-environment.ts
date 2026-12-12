export type EnvironmentEffectKind =
  | "rain" | "snow" | "fog" | "mist" | "wind" | "clouds"
  | "dust" | "leaves" | "embers" | "lightning" | "magical-particles";

export interface SceneEnvironmentLayer {
  readonly id: string;
  readonly kind: EnvironmentEffectKind;
  readonly intensity: number;
  readonly speed: number;
  readonly directionDegrees: number;
  readonly opacity: number;
  readonly regionId?: string;
  readonly enabled: boolean;
  readonly seed: number;
}

export interface SceneEnvironmentState {
  readonly sceneId: string;
  readonly layers: readonly SceneEnvironmentLayer[];
  readonly revision: number;
}

export function createSceneEnvironment(sceneId: string): SceneEnvironmentState {
  if (!sceneId.trim()) throw new RangeError("Scene id is required.");
  return { sceneId, layers: [], revision: 1 };
}

export function addEnvironmentLayer(
  state: SceneEnvironmentState,
  layer: SceneEnvironmentLayer,
  expectedRevision: number,
): SceneEnvironmentState {
  assertRevision(state, expectedRevision);
  validateLayer(layer);
  if (state.layers.some((item) => item.id === layer.id)) {
    throw new RangeError("Environment layer ids must be unique within a scene.");
  }
  return { ...state, layers: [...state.layers, { ...layer }], revision: state.revision + 1 };
}

export function updateEnvironmentLayer(
  state: SceneEnvironmentState,
  layerId: string,
  changes: Partial<Omit<SceneEnvironmentLayer, "id">>,
  expectedRevision: number,
): SceneEnvironmentState {
  assertRevision(state, expectedRevision);
  const existing = state.layers.find((layer) => layer.id === layerId);
  if (!existing) throw new RangeError("Environment layer was not found.");
  const updated = { ...existing, ...changes, id: existing.id };
  validateLayer(updated);
  return {
    ...state,
    layers: state.layers.map((layer) => layer.id === layerId ? updated : layer),
    revision: state.revision + 1,
  };
}

export function removeEnvironmentLayer(
  state: SceneEnvironmentState,
  layerId: string,
  expectedRevision: number,
): SceneEnvironmentState {
  assertRevision(state, expectedRevision);
  if (!state.layers.some((layer) => layer.id === layerId)) {
    throw new RangeError("Environment layer was not found.");
  }
  return {
    ...state,
    layers: state.layers.filter((layer) => layer.id !== layerId),
    revision: state.revision + 1,
  };
}

function validateLayer(layer: SceneEnvironmentLayer): void {
  if (!layer.id.trim()) throw new RangeError("Environment layer id is required.");
  if (!Number.isFinite(layer.intensity) || layer.intensity < 0 || layer.intensity > 1) {
    throw new RangeError("Environment intensity must be between 0 and 1.");
  }
  if (!Number.isFinite(layer.opacity) || layer.opacity < 0 || layer.opacity > 1) {
    throw new RangeError("Environment opacity must be between 0 and 1.");
  }
  if (!Number.isFinite(layer.speed) || layer.speed < 0) {
    throw new RangeError("Environment speed must be non-negative.");
  }
  if (!Number.isFinite(layer.directionDegrees)) {
    throw new RangeError("Environment direction must be finite.");
  }
  if (!Number.isSafeInteger(layer.seed) || layer.seed < 0) {
    throw new RangeError("Environment seed must be a non-negative integer.");
  }
}

function assertRevision(state: SceneEnvironmentState, expectedRevision: number): void {
  if (!Number.isSafeInteger(expectedRevision) || expectedRevision !== state.revision) {
    throw new RangeError("Scene environment revision conflict.");
  }
}
