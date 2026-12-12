import type { PreparationSource, PreparationSourcePassage, SourceKind } from "./index.js";

export interface TextSourceInput {
  readonly idPrefix: string;
  readonly preparationId: string;
  readonly createdBy: string;
  readonly displayName: string;
  readonly text: string;
  readonly kind: SourceKind;
  readonly version?: number;
  readonly maxCharacters?: number;
}

export interface IngestedTextSource {
  readonly source: PreparationSource;
  readonly passages: readonly PreparationSourcePassage[];
  /** Exact normalized input retained for private application storage. */
  readonly text: string;
}

/**
 * Minimal, dependency-free adapter for pasted notes and plain-text imports.
 * It creates provenance records only; it does not interpret or rewrite content.
 * The fingerprint is a change-detection checksum, not a security primitive.
 */
export function ingestTextSource(input: TextSourceInput): IngestedTextSource {
  requireText(input.idPrefix, "Source id prefix");
  requireText(input.preparationId, "Preparation id");
  requireText(input.createdBy, "Creator");
  requireText(input.displayName, "Display name");
  if (typeof input.text !== "string" || !input.text.trim()) {
    throw new RangeError("Source text must not be empty.");
  }
  const maxCharacters = input.maxCharacters ?? 2_000_000;
  if (!Number.isInteger(maxCharacters) || maxCharacters < 1 || input.text.length > maxCharacters) {
    throw new RangeError("Source text exceeds the configured character limit.");
  }
  const version = input.version ?? 1;
  if (!Number.isInteger(version) || version < 1) throw new RangeError("Source version must be a positive integer.");
  if (input.kind !== "document" && input.kind !== "pasted-notes") throw new RangeError("Unsupported source kind.");

  const passages = splitParagraphs(input.text).map((part, index) => ({
    id: input.idPrefix + "-passage-" + (index + 1),
    preparationId: input.preparationId,
    sourceId: input.idPrefix,
    sourceVersion: version,
    locator: { kind: "text-offset" as const, start: part.start, end: part.end },
    excerpt: part.text,
  }));
  const source: PreparationSource = {
    id: input.idPrefix,
    preparationId: input.preparationId,
    createdBy: input.createdBy,
    kind: input.kind,
    displayName: input.displayName,
    contentFingerprint: fingerprint(input.text),
    status: "active",
    version,
  };
  return { source, passages, text: input.text };
}

function splitParagraphs(text: string): Array<{ start: number; end: number; text: string }> {
  const result: Array<{ start: number; end: number; text: string }> = [];
  const separator = /\\r?\\n[ \\t]*\\r?\\n+/g;
  let cursor = 0;
  for (const match of text.matchAll(separator)) {
    appendParagraph(result, text, cursor, match.index ?? cursor);
    cursor = (match.index ?? cursor) + match[0].length;
  }
  appendParagraph(result, text, cursor, text.length);
  return result;
}

function appendParagraph(
  result: Array<{ start: number; end: number; text: string }>,
  text: string,
  from: number,
  to: number,
): void {
  const raw = text.slice(from, to);
  const leading = raw.length - raw.trimStart().length;
  const trailing = raw.length - raw.trimEnd().length;
  const start = from + leading;
  const end = to - trailing;
  if (end > start) result.push({ start, end, text: text.slice(start, end) });
}

function fingerprint(text: string): string {
  let hash = 0x811c9dc5;
  for (let index = 0; index < text.length; index += 1) {
    hash ^= text.charCodeAt(index);
    hash = Math.imul(hash, 0x01000193);
  }
  return "fnv1a32:" + (hash >>> 0).toString(16).padStart(8, "0");
}

function requireText(value: string, label: string): void {
  if (typeof value !== "string" || !value.trim()) throw new RangeError(label + " is required.");
}
