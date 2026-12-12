export type Point2D = { readonly x: number; readonly y: number };

export type EffectGeometry =
  | { readonly kind: "circle"; readonly center: Point2D; readonly radius: number }
  | { readonly kind: "line"; readonly start: Point2D; readonly end: Point2D; readonly width: number }
  | { readonly kind: "rectangle"; readonly origin: Point2D; readonly width: number; readonly height: number; readonly rotationDegrees?: number }
  | { readonly kind: "polygon"; readonly points: readonly Point2D[]; readonly closed: true }
  | { readonly kind: "path"; readonly points: readonly Point2D[]; readonly width: number; readonly closed?: boolean };

export type EffectLifecycle = "preview" | "active" | "paused" | "ended";

export interface PersistentMapEffect {
  readonly id: string;
  readonly sceneId: string;
  readonly ownerId: string;
  readonly sourceId?: string;
  readonly geometry: EffectGeometry;
  readonly lifecycle: EffectLifecycle;
  readonly createdAt: number;
  readonly expiresAt?: number;
  readonly concentrationOwnerId?: string;
  readonly revision: number;
}

export function validatePoint(point: Point2D): void {
  if (!Number.isFinite(point.x) || !Number.isFinite(point.y)) {
    throw new RangeError("Geometry coordinates must be finite numbers.");
  }
}

export function validateGeometry(geometry: EffectGeometry): void {
  switch (geometry.kind) {
    case "circle":
      validatePoint(geometry.center);
      assertPositive(geometry.radius, "Circle radius");
      return;
    case "line":
      validatePoint(geometry.start);
      validatePoint(geometry.end);
      if (samePoint(geometry.start, geometry.end)) throw new RangeError("Line endpoints must differ.");
      assertPositive(geometry.width, "Line width");
      return;
    case "rectangle":
      validatePoint(geometry.origin);
      assertPositive(geometry.width, "Rectangle width");
      assertPositive(geometry.height, "Rectangle height");
      if (geometry.rotationDegrees !== undefined && !Number.isFinite(geometry.rotationDegrees)) {
        throw new RangeError("Rectangle rotation must be finite.");
      }
      return;
    case "polygon":
      validatePoints(geometry.points, 3);
      if (geometry.closed !== true) throw new RangeError("Polygon geometry must be closed.");
      return;
    case "path":
      validatePoints(geometry.points, 2);
      assertPositive(geometry.width, "Path width");
      return;
    default:
      assertNever(geometry);
  }
}

export function createMapEffect(input: Omit<PersistentMapEffect, "revision">): PersistentMapEffect {
  if (!input.id.trim() || !input.sceneId.trim() || !input.ownerId.trim()) {
    throw new RangeError("Effect, scene, and owner ids are required.");
  }
  if (!Number.isFinite(input.createdAt) || input.createdAt < 0) {
    throw new RangeError("Effect creation time must be a non-negative timestamp.");
  }
  if (input.expiresAt !== undefined &&
      (!Number.isFinite(input.expiresAt) || input.expiresAt <= input.createdAt)) {
    throw new RangeError("Effect expiry must be later than its creation time.");
  }
  validateGeometry(input.geometry);
  return { ...input, revision: 1 };
}

export function updateMapEffectGeometry(
  effect: PersistentMapEffect,
  geometry: EffectGeometry,
  expectedRevision: number,
): PersistentMapEffect {
  assertRevision(effect, expectedRevision);
  if (effect.lifecycle === "ended") throw new RangeError("Ended effects cannot be edited.");
  validateGeometry(geometry);
  return { ...effect, geometry, revision: effect.revision + 1 };
}

export function setMapEffectLifecycle(
  effect: PersistentMapEffect,
  lifecycle: Exclude<EffectLifecycle, "preview">,
  expectedRevision: number,
): PersistentMapEffect {
  assertRevision(effect, expectedRevision);
  if (effect.lifecycle === "ended" && lifecycle !== "ended") {
    throw new RangeError("Ended effects cannot be reactivated.");
  }
  return { ...effect, lifecycle, revision: effect.revision + 1 };
}

function validatePoints(points: readonly Point2D[], minimum: number): void {
  if (!Array.isArray(points) || points.length < minimum) {
    throw new RangeError(`Geometry requires at least ${minimum} points.`);
  }
  points.forEach(validatePoint);
}

function assertPositive(value: number, label: string): void {
  if (!Number.isFinite(value) || value <= 0) throw new RangeError(`${label} must be positive.`);
}

function samePoint(a: Point2D, b: Point2D): boolean {
  return a.x === b.x && a.y === b.y;
}

function assertRevision(effect: PersistentMapEffect, expectedRevision: number): void {
  if (!Number.isSafeInteger(expectedRevision) || expectedRevision !== effect.revision) {
    throw new RangeError("Map effect revision conflict.");
  }
}

function assertNever(value: never): never {
  throw new RangeError(`Unsupported geometry: ${String(value)}`);
}
