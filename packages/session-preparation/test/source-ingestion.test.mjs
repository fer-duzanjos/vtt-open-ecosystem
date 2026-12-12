import test from "node:test";
import assert from "node:assert/strict";
import { createPreparationGraph } from "../dist/index.js";
import { ingestTextSource } from "../dist/source-ingestion.js";

const input = {
  idPrefix: "source-1", preparationId: "prep-1", createdBy: "gm-1",
  displayName: "Session notes", text: "Opening\n\nThe door is locked.\nA hidden clue waits.",
  kind: "pasted-notes",
};

test("ingests pasted text without rewriting it and creates offset-based passages", () => {
  const result = ingestTextSource(input);
  assert.equal(result.text, input.text);
  assert.equal(result.source.kind, "pasted-notes");
  assert.equal(result.passages.length, 3);
  for (const passage of result.passages) {
    assert.equal(input.text.slice(passage.locator.start, passage.locator.end), passage.excerpt);
  }
  const graph = createPreparationGraph({
    preparation: { id: "prep-1", createdBy: "gm-1", title: "Session", status: "draft", sourceIds: [result.source.id] },
    sources: [result.source], passages: result.passages, nodes: [], edges: [],
  });
  assert.equal(graph.passages.length, 3);
});

test("uses stable fingerprints for identical text and changes them when text changes", () => {
  assert.equal(ingestTextSource(input).source.contentFingerprint, ingestTextSource(input).source.contentFingerprint);
  assert.notEqual(ingestTextSource(input).source.contentFingerprint, ingestTextSource({ ...input, text: input.text + "!" }).source.contentFingerprint);
});

test("rejects empty input, invalid versions and oversized text", () => {
  assert.throws(() => ingestTextSource({ ...input, text: "  " }), /must not be empty/);
  assert.throws(() => ingestTextSource({ ...input, version: 0 }), /positive integer/);
  assert.throws(() => ingestTextSource({ ...input, maxCharacters: 4 }), /character limit/);
});

test("supports imported plain text as a document source", () => {
  const result = ingestTextSource({ ...input, kind: "document", displayName: "adventure.txt" });
  assert.equal(result.source.kind, "document");
});
