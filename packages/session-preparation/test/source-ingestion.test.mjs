import test from "node:test";
import assert from "node:assert/strict";
import { createPreparationGraph } from "../dist/index.js";
import { ingestTextSource } from "../dist/source-ingestion.js";

const input = {
  idPrefix: "source-1", preparationId: "prep-1", createdBy: "gm-1",
  displayName: "Session notes", text: "Opening\n\nThe door is locked.\nA hidden clue waits.",
  kind: "pasted-notes",
};

test("ingests pasted text without rewriting it and creates paragraph passages with exact offsets", () => {
  const result = ingestTextSource(input);
  assert.equal(result.text, input.text);
  assert.equal(result.source.kind, "pasted-notes");
  assert.deepEqual(result.passages.map((passage) => passage.excerpt), [
    "Opening",
    "The door is locked.\nA hidden clue waits.",
  ]);
  for (const passage of result.passages) {
    assert.equal(input.text.slice(passage.locator.start, passage.locator.end), passage.excerpt);
  }
  const graph = createPreparationGraph({
    preparation: { id: "prep-1", createdBy: "gm-1", title: "Session", status: "draft", sourceIds: [result.source.id] },
    sources: [result.source], passages: result.passages, nodes: [], edges: [],
  });
  assert.equal(graph.passages.length, 2);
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

test("splits on blank lines with CRLF endings, whitespace-only lines and repeated separators", () => {
  const text = "  Intro\r\n\r\n\r\nRoom one\r\nstill room one\n \t\n\nRoom two  \n";
  const result = ingestTextSource({ ...input, text });
  assert.deepEqual(result.passages.map((passage) => passage.excerpt), [
    "Intro",
    "Room one\r\nstill room one",
    "Room two",
  ]);
  for (const passage of result.passages) {
    assert.equal(text.slice(passage.locator.start, passage.locator.end), passage.excerpt);
    assert.equal(passage.sourceVersion, 1);
  }
  assert.deepEqual(result.passages.map((passage) => passage.id), [
    "source-1-passage-1", "source-1-passage-2", "source-1-passage-3",
  ]);
});

test("rejects unsupported source kinds", () => {
  assert.throws(() => ingestTextSource({ ...input, kind: "image" }), /Unsupported source kind/);
});
