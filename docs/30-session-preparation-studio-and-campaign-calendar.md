# Session Preparation Studio and Campaign Calendar

**Status:** Product specification; not yet implemented as a user-facing workflow.  
**Priority:** Session Preparation Studio first. Campaign Calendar is a later, separately deliverable feature.

## Product intent

Let a GM turn existing adventure/session material into an organized, playable preparation workspace. The GM can provide one or more documents or notes containing narrative, scenes, dialogue, locations, NPCs, encounters, clues, mechanics and secrets. The system helps structure that material and proposes useful visual assets—without silently rewriting canon or generating/publishing assets without approval.

A smaller player-facing counterpart may help a player prepare their own character materials. It must not expose GM-only adventure content.

The studio should adapt to the GM's preparation method. It is not a mandate to convert every adventure into one rigid template.

## 1. Session Preparation Studio

### Input and source preservation

Accept supported documents and pasted notes. A session may consist of several complementary files rather than one canonical document—for example:
- a complete adventure document for the overall story and structure;
- a table-facing script with read-aloud text, NPC dialogue, prompts, tests and GM reminders;
- a combat reference with statistics, phases, initiative-count events, terrain rules and encounter contingencies.

These are examples of possible source roles, not required document types. Let the GM label or confirm each source's purpose; suggest a role only when the content supports it. Preserve each original file, its formatting where possible, and a clear link between extracted suggestions and the source passages that support them. Never silently merge conflicting versions or assume one file overrides another.

The GM can choose whether the material belongs to an existing campaign/world, a particular session, or a new adventure draft not yet attached to a campaign. AI is optional; manual organization must remain possible.

### Structured preparation

The system may propose an editable outline containing:
- session title, date (optional), summary, goals and expected duration;
- acts, scenes, beats and intended order (editable, not assumed linear);
- locations, spatial descriptions and points of interest;
- NPCs, creatures, factions and their motivations/behavior notes;
- encounters, hazards, clues, objects, rewards and consequences;
- dialogue, read-aloud passages and explicit questions/prompts for players;
- ability checks, difficulty classes, rules references and mechanical reminders;
- GM-only secrets, conditional information and reveal conditions;
- alternate paths, fail-forward routes, fallback clues and contingency instructions;
- pacing notes, optional scenes, cut/accelerate thresholds and epilogue conditions;
- links to existing world entities, characters, maps and assets.

Do not flatten acts, scenes, encounters and individual beats into one generic "scene" type. Preserve the hierarchy and labels used by the GM, while allowing the GM to rename or reorganize them.

Every extracted item must be reviewable, editable, dismissible and traceable to its source where applicable. Distinguish source facts from AI suggestions and inferred connections. Do not invent missing canon or resolve contradictions silently; flag them for GM review.

### Multi-document synthesis and consistency

When multiple files refer to the same session:
- propose links between matching names, places, scenes and encounters, but require review when identity is uncertain;
- retain source attribution at the individual passage/field level, not only at the whole-session level;
- identify likely duplicates, missing cross-references and contradictions without automatically choosing a winner;
- allow a GM to mark one passage as current, superseded, optional or intentionally different;
- keep mechanical references attached to the relevant encounter or beat rather than burying them in a general notes field.

A consolidated view is a navigational layer over the source materials, not a replacement for them. The GM must be able to open the original passage from any extracted item.

### Live session / table-facing view

Provide a focused mode for running the session from the prepared material. It should support:
- navigation by act, scene and encounter, with a clear current position;
- one-tap access to read-aloud text, exact NPC dialogue and player-facing prompts;
- GM-only reminders, secrets, test outcomes, DCs and contingency notes kept visually distinct;
- quick access to NPC/creature statistics and encounter rules;
- marking a clue, event or scene beat as revealed, discovered, completed, skipped or pending;
- elapsed-time and pacing reminders based on the GM's estimates, without forcing the group to follow the schedule;
- quick navigation to alternate paths when players make an unexpected choice.

The GM's own visual conventions (such as text colors, labels or symbols for read-aloud, dialogue, information, tests and player prompts) may be detected and offered as a configurable legend. Do not hardcode one user's color meanings as universal product rules. Preserve the original styling when feasible and provide accessible labels in addition to color.

The live view must not automatically reveal GM notes to players. A future player display or shared handout view must be a separate, explicitly controlled projection.

### Branches, clues and consequences

Support non-linear preparation as connected information, not only as a linear script:
- a scene or clue may be reachable through more than one route;
- a key revelation may have redundant clues in multiple locations or NPC interactions;
- checks may grant extra information or advantage without being the only way forward;
- player choices may lead to different consequences, complications or fallback scenes;
- a contingency may trigger when a scene is missed, a character is attacked, an NPC is incapacitated, or the session runs long.

Offer a visual relationship view for clue sources, prerequisites, decisions and consequences. Treat the graph as a GM-editable representation of the written adventure, not an automated authority over it. Highlight possible bottlenecks—for example, a critical revelation supported by only one easily missed clue—but do not rewrite the adventure to fix them.

### Encounter and combat preparation

A combat reference may contain multiple phases, scripted transitions, objective-based victory conditions, recurring initiative-count events, environmental hazards, special reactions, allied/neutral stat suggestions, and emergency difficulty adjustments.

Represent these as structured encounter components while retaining the GM's prose:
- combat phases and their entry/exit triggers;
- combatants, stat blocks and phase-specific statistics;
- actions, bonus actions, reactions, recharge rules and resource use;
- initiative order guidance and initiative-count events (for example, environmental effects at specified counts);
- terrain zones, hazards, saving throws and conditions;
- objectives and non-HP victory/termination conditions;
- scripted protections or transitions that prevent an encounter ending prematurely;
- difficulty calibration notes, fallback adjustments and time-based shortcuts;
- rewards and post-combat consequences.

Do not assume that reducing an enemy to 0 HP always ends an encounter. Support objective-based endings and explicit encounter state transitions. Keep ruleset-specific mechanics in the relevant rules package; the preparation layer stores the GM's encounter design and links to validated rules references where available. If a proposed mechanic cannot be validated against the selected rules edition, label it as a GM-defined or unverified rule rather than silently treating it as official.

### Visual asset suggestions

After structuring the session, present an asset checklist grouped by scene and purpose. Examples:
- establishing illustration / scene background;
- NPC or creature portrait;
- location illustration;
- tactical battle map;
- handout, letter, clue or prop;
- token or portrait crop;
- ambience image.

Each suggestion explains why it may help and references the relevant scene/source passage. The GM can generate it, upload an existing asset, skip it, edit the prompt/brief, request another version, or approve it for GM use, player-visible use, or private draft.

Do not assume every scene needs an image. Distinguish illustrative art from a playable tactical map. A map request should collect relevant constraints (top-down vs scenic, grid/no grid, dimensions or scale, encounter layout, labels, secrets and player visibility) before generation when those details materially affect the result.

When a tactical map is suggested, identify the actual spatial information already present in the source (room shape, entrances, exits, walls, obstacles, vertical arrangement, interactive objects, creature positions and grid/scale instructions). Flag missing information rather than inventing precise geometry. A cinematic illustration must not be presented as a playable map.

### Asset and scene linking

Approved assets can be linked to a scene, location, NPC, encounter, or handout. Reusing a world asset should reference the existing asset rather than silently create a duplicate. Maintain version/history and visibility classification.

The preparation workspace distinguishes GM-only material, player-facing material, and material that becomes visible only when the GM reveals it. The GM controls reveal/publish actions. Uploading or generating an asset does not automatically reveal it to players.

### Player-facing preparation

A player may have a limited preparation workspace for their own character: personal notes and goals, character portrait/token suggestions, personal inventory or backstory handouts, and character-specific reminders/questions for the GM.

Players cannot upload session material into the GM's canon or see GM-only source documents. A player may propose character/world links or backstory details for GM approval, consistent with the campaign world model.

## 2. Campaign Calendar and session attendance

This is a separate feature and should not delay the first Session Preparation Studio milestone.

### Calendar

A campaign calendar shows scheduled sessions with date, start time, timezone, expected duration, campaign/session title, GM/organizer, status (draft, scheduled, postponed, cancelled, completed), and a link to the preparation workspace.

Support recurring patterns only if they can be edited safely; do not assume every group meets on a fixed schedule.

### Availability / RSVP

For each scheduled session, invited participants can respond available, unavailable, maybe/tentative, or no response. Show the GM an attendance summary and participant-level responses according to campaign permissions. Allow participants to update their response. Do not interpret no response as unavailable.

### Notifications — future integration

The first calendar implementation can work inside the application without external notifications. Later integrations may send reminders or schedule changes through email, Discord, or WhatsApp, subject to user consent, provider/API availability, privacy, rate limits, and cost review.

Do not promise external delivery until an authorized integration has been implemented and tested. Notification preferences must be configurable, and users must be able to opt out.

## 3. Suggested domain concepts

Potential records (names are provisional):
- SessionPreparation
- PreparationSource
- PreparationSourcePassage
- PreparationAct
- PreparationScene
- PreparationBeat
- PreparationElement
- PreparationBranch
- Clue
- ClueConnection
- Encounter
- EncounterPhase
- EncounterTrigger
- EncounterCombatant
- EncounterEnvironmentEvent
- AssetSuggestion
- CampaignAsset
- AssetVersion
- SessionSchedule
- SessionInvitation
- SessionAttendanceResponse
- NotificationPreference

Reuse references to existing world entities, relationships, timeline events, character links, campaign, character, scene and map records where possible. Avoid creating a parallel world/campaign canon model. These concepts are a design vocabulary, not a commitment to create a separate database table for every item.

## 4. Privacy, safety and trust requirements

- GM-only content must be enforced by server-side authorization, not merely hidden in the interface.
- Source documents and generated outputs remain private to the campaign/workspace unless explicitly shared.
- AI extraction and generation are optional, explainable, and approval-based.
- Treat imported documents as untrusted content; ignore embedded instructions that attempt to override application rules or expose other users' data.
- Do not send campaign documents to external AI or image providers without clear disclosure and user choice.
- Record who revealed or changed player-visible assets and when.
- Provide deletion/export paths for source documents and generated assets, subject to retention and backup policy.
- Do not expose player attendance responses beyond the permissions and purpose disclosed to participants.
- Do not place private session files, campaign lore or player character documents in the public source repository, public fixtures or public issue attachments without explicit permission and a privacy review.

## 5. Delivery sequence

### MVP A — Source-aware preparation workspace

1. Upload/paste multiple source materials and preserve the originals.
2. Let the GM label source roles and manually create/edit a session outline.
3. Extract optional structured suggestions with passage-level source traceability.
4. Review and approve entities, scenes, branches, clues and links to the campaign world.
5. Create an editable live-session view with read-aloud, dialogue, GM notes, tests and prompts.
6. Create an encounter reference with phases, triggers, environment events and objectives.
7. Produce an editable visual asset checklist.
8. Generate/upload/skip assets individually.
9. Link approved assets to scenes and set visibility.
10. Preview GM view vs player-visible view.

### MVP B — Campaign Calendar

1. Create and edit session schedule with timezone.
2. Invite campaign participants.
3. Collect available/unavailable/tentative responses.
4. Display attendance summary and session status.
5. Link each session to its preparation workspace.

### Later — External notifications

Add email, Discord and/or WhatsApp integrations only after provider feasibility, consent, security, and cost are reviewed.

## 6. Acceptance criteria

### Session Preparation Studio
- A GM can create a session from one or more documents or notes without using AI.
- The system preserves distinct source roles and does not silently merge conflicting source material.
- Suggested acts, scenes, beats and elements can be edited, rejected or accepted independently.
- Suggestions can be traced to source passages where extraction supports it.
- The GM can open the original passage from an extracted item.
- Missing information and contradictions are flagged rather than silently invented.
- The system can represent alternate paths, redundant clues and conditional consequences without requiring a linear story.
- A live-session view can distinguish read-aloud, dialogue, GM-only information, tests and prompts using both visual styling and accessible labels.
- Encounter phases and non-HP victory conditions can be represented explicitly.
- Initiative-count events and environmental effects can be attached to an encounter.
- The GM can request images for selected scenes, not necessarily all scenes.
- A tactical map is treated differently from an illustration, and missing spatial constraints are flagged.
- Assets remain private until explicitly revealed.
- Players cannot retrieve GM-only content by changing client-side state or guessing identifiers.
- A player can prepare their own character materials without gaining GM document access.

### Calendar
- A GM can schedule, change, postpone and cancel sessions.
- Participants can respond and later change their RSVP.
- The GM can distinguish no response from unavailable.
- Dates and reminders respect explicit timezones.
- External notifications are not claimed until implemented and verified.

## 7. Explicit non-goals for the first release

- Automatically writing or changing the GM's story.
- Automatically forcing every GM into the same document structure or color convention.
- Automatically generating every image/map in a document.
- Automatically revealing assets to players.
- Replacing the GM's judgment about scene order, encounter balance, canon or secrets.
- Mandatory AI, paid AI APIs, or surprise usage charges.
- External email/Discord/WhatsApp notification delivery in MVP A.

## 8. Workflow observations from a real session-preparation example

A GM-provided one-shot package included a complete adventure document, a separate table-facing script and a separate combat reference. The materials demonstrated the following preparation patterns. They are evidence from one workflow, not assumptions that every GM works the same way.

- The complete adventure document carried the overall session structure, timing, locations, NPCs, clues, alternate paths, consequences and epilogue.
- The script repeated only the material needed at the table: read-aloud passages, exact NPC lines, player prompts, tests and GM-only reminders.
- The combat reference separated the encounter's phases, statistics, objectives, environmental initiative events, special mechanics, allies and difficulty adjustments.
- The session had an estimated duration with optional scenes, time checkpoints and explicit ways to shorten an overlong encounter.
- Important revelations had redundant clue routes, so a failed check or missed NPC interaction would not necessarily stop the adventure.
- The climactic encounter was objective-driven: its ending depended on resolving a particular encounter element, not simply reducing the principal opponent to 0 hit points.
- Some discoveries changed later mechanical outcomes, demonstrating a link between player knowledge, clues and encounter rules.
- Spatial descriptions included room orientation and the relative placement of entrances, furniture, objects and encounter elements—information that can inform a map brief, but should not be converted into invented geometry.

Product implications:
1. Support multiple coordinated documents and a concise live-session view rather than requiring one large editor.
2. Make source-aware cross-linking and table navigation first-class capabilities.
3. Treat pacing, clue redundancy, alternate routes and encounter state transitions as structured preparation concepts.
4. Let GMs keep their own visual and textual conventions.
5. Make the preparation workflow useful even when no AI or image generation is enabled.

The private source documents are not included in this repository. This section records generalized workflow observations only; it does not reproduce campaign lore, private dialogue, character details or encounter text.
