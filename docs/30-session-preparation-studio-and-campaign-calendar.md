# Session Preparation Studio and Campaign Calendar

**Status:** Product specification; not yet implemented as a user-facing workflow.  
**Priority:** Session Preparation Studio first. Campaign Calendar is a later, separately deliverable feature.

## Product intent

Let a GM turn existing adventure/session material into an organized, playable preparation workspace. The GM can provide a document or notes containing narrative, scenes, dialogue, locations, NPCs, encounters, clues, and secrets. The system helps structure that material and proposes useful visual assets—without silently rewriting canon or generating/publishing assets without approval.

A smaller player-facing counterpart may help a player prepare their own character materials. It must not expose GM-only adventure content.

## 1. Session Preparation Studio

### Input

Accept supported documents and pasted notes. Preserve the original source and provide a clear link between extracted suggestions and the source passages that support them.

The GM can choose whether the material belongs to an existing campaign/world, a particular session, or a new adventure draft not yet attached to a campaign. AI is optional; manual organization must remain possible.

### Structured preparation

The system may propose an editable outline containing:
- session title, date (optional), summary and goals;
- scenes and intended order (editable, not assumed linear);
- locations and points of interest;
- NPCs, creatures and factions;
- encounters, hazards, clues, objects and rewards;
- dialogue or read-aloud passages;
- GM-only secrets and conditional information;
- links to existing world entities, characters, maps and assets.

Every extracted item must be reviewable, editable, dismissible and traceable to its source where applicable. Distinguish source facts from AI suggestions and inferred connections. Do not invent missing canon or resolve contradictions silently; flag them for GM review.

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
- PreparationScene
- PreparationElement
- AssetSuggestion
- CampaignAsset
- AssetVersion
- SessionSchedule
- SessionInvitation
- SessionAttendanceResponse
- NotificationPreference

Reuse references to existing world entities, relationships, timeline events, character links, campaign, character, scene and map records where possible. Avoid creating a parallel world/campaign canon model.

## 4. Privacy, safety and trust requirements

- GM-only content must be enforced by server-side authorization, not merely hidden in the interface.
- Source documents and generated outputs remain private to the campaign/workspace unless explicitly shared.
- AI extraction and generation are optional, explainable, and approval-based.
- Treat imported documents as untrusted content; ignore embedded instructions that attempt to override application rules or expose other users' data.
- Do not send campaign documents to external AI or image providers without clear disclosure and user choice.
- Record who revealed or changed player-visible assets and when.
- Provide deletion/export paths for source documents and generated assets, subject to retention and backup policy.
- Do not expose player attendance responses beyond the permissions and purpose disclosed to participants.

## 5. Delivery sequence

### MVP A — Session Preparation Studio
1. Upload/paste source material and preserve the original.
2. Manually create/edit session and scene outline.
3. Generate optional structured suggestions with source traceability.
4. Review and approve extracted entities and links to the campaign world.
5. Produce an editable visual asset checklist.
6. Generate/upload/skip assets individually.
7. Link approved assets to scenes and set visibility.
8. Preview GM view vs player-visible view.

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
- A GM can create a session from a document or notes without using AI.
- Suggested scenes and elements can be edited, rejected or accepted independently.
- Suggestions can be traced to source passages where extraction supports it.
- Missing information and contradictions are flagged rather than silently invented.
- The GM can request images for selected scenes, not necessarily all scenes.
- A tactical map is treated differently from an illustration.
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
- Automatically generating every image/map in a document.
- Automatically revealing assets to players.
- Replacing the GM's judgment about scene order, encounter balance, canon or secrets.
- Mandatory AI, paid AI APIs, or surprise usage charges.
- External email/Discord/WhatsApp notification delivery in MVP A.
