# Text source ingestion adapter

**Status:** Implemented dependency-free domain adapter; no browser upload UI, file parser, private storage, OCR, or AI extraction is included.

## Supported first slice

The `ingestTextSource` adapter accepts pasted notes or already-decoded plain text. It preserves the exact input string, creates a source record, computes a lightweight FNV-1a change-detection fingerprint, and splits the text into paragraph passages with exact text offsets. A paragraph boundary is one or more blank lines (lines that are empty or contain only spaces/tabs), with LF or CRLF endings. Single line breaks stay inside a passage, and leading/trailing whitespace is excluded from each passage's offsets without changing the stored text. The passages can be passed directly into `createPreparationGraph`.

The fingerprint is not cryptographic and must not be used for integrity, authentication, or security decisions. Applications needing cryptographic content identity should calculate a SHA-256 digest in their infrastructure layer.

## Privacy and limits

- This package does not persist source text or send it anywhere.
- The caller owns private storage and access control.
- The default input limit is 2,000,000 JavaScript characters and can be lowered by the caller.
- Text offsets refer to the exact original JavaScript string; do not normalize line endings after ingestion.
- Importing a PDF, DOCX, image, or archive requires a separate parser adapter and security review. No such parser is implied by this text adapter.
- Extraction, classification, linking, and canon decisions remain outside this adapter and require GM review.

## Next application boundary

A browser workflow can call this adapter after a user chooses a file or pastes notes, then store the original bytes/text privately. It must keep original files and passage provenance, handle duplicate names, version changes and stale locators, and never place source content in public logs or analytics.
