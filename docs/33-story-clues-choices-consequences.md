# Story Clues, Player Choices and Consequences

**Status:** Implemented as a pure domain analysis helper; no story editor or live player-choice UI is implemented.

## Purpose

Represent discoveries, choices, alternate routes and consequences as explicit links in the preparation graph. The model must support multiple ways to reach a discovery or scene. It must not assume a fixed clue count, a mandatory sequence, or a single canonical ending.

## Node and edge conventions

Use existing preparation nodes:
- `clue` for a discovery or piece of evidence;
- `scene`, `act` or `beat` for story destinations and developments;
- `player-prompt` for a question or choice presented to the table;
- `gm-note` for private adjudication and consequences.

Use explicit directional edges:
- `reveals`: the source node reveals the destination node;
- `leads-to`: a scene, clue or choice opens a route to the destination;
- `offers-choice`: a scene offers a player-prompt node;
- `results-in`: a choice leads to a possible consequence or next scene;
- `alternative-to`: two nodes are alternate routes; route analysis treats this link as symmetric;
- `consequence-of`: records a consequence relationship where the GM wants to express dependency rather than navigation;
- `requires`: an explicit prerequisite, never inferred from order or proximity.

A choice can have several `results-in` edges. This records possible outcomes without selecting one automatically. The GM adjudicates what happened and what becomes canon.

## Route analysis

`analyzeStoryRoutes(graph, startNodeIds, targetNodeIds)` returns one shortest explicitly linked route per requested target, plus target IDs with no route. Traversal follows `reveals`, `precedes`, `leads-to`, `results-in` and symmetric `alternative-to` links. It does not traverse every relationship type.

Unreachable targets are advisory diagnostics, not validation failures: optional scenes, secrets and deliberately isolated material are legitimate. The helper does not assert that every target must be reachable, that every clue is necessary, or that one route is better.

Choice/consequence diagnostics are deliberately lightweight and should not be treated as a complete narrative validator. The GM remains responsible for reviewing the intended meaning of links.

## Privacy and provenance

Every node retains the existing source classification, passage references, review status and visibility. Keep private consequences and unrevealed clues GM-only or reveal-controlled. Player projections must continue to remove hidden nodes and all edges that would disclose them. A route analysis is a GM-side preparation aid; do not expose its diagnostics or hidden node IDs to players.

## Explicit non-goals

- No automatic story generation or canon selection.
- No requirement for a fixed number of clues or endings.
- No automatic success/failure resolution based on a choice.
- No assumption that a missing clue blocks progress.
- No player-facing editor, persistence, multiplayer synchronization or AI extraction in this domain package.
