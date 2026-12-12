# Campaign World Entities, Factions, and Character Belonging

## Status
Product requirement and domain-model proposal. This document defines a structured worldbuilding capability for the independent VTT. It does not imply that the campaign database, world editor, or user interface is implemented yet.

## Product goal
A GM should be able to build a campaign world as a connected setting rather than a collection of disconnected notes. Cities, settlements, regions, factions, clans, guilds, orders, religions, cultures, and important people can be placed in the world, related to one another, and connected to player characters.

A player should be able to create a character who belongs to that setting. The character can have a hometown, citizenship, faction membership, clan heritage, allegiance, former affiliation, rivalry, or personal relationship with a place or organization. Those relationships should make the character feel rooted in the campaign without forcing the player to accept a backstory they did not choose.

## Core concepts
### World and campaign
- A world is a reusable setting container with its own canon, timeline, locations, organizations, and people.
- A campaign is a play experience using a world, with a party, sessions, permissions, and campaign-specific changes.
- A world may be used by more than one campaign. A campaign may fork or override selected world details without silently changing the source world.
- For the first release, a world may be scoped to one campaign if reusable-world support would delay a secure and understandable MVP. The data model should not make later reuse impossible.

### Locations
A location is a structured place in the world: continent, region, kingdom, city, town, village, district, fortress, temple, tavern, estate, ruin, dungeon, or named point of interest.
Suggested fields: stable ID, name, location type, parent location, descriptions, GM notes, optional map coordinates/reference, controlling authority, resident organizations, visibility, tags, aliases, provenance, and optional timeline dates.
Locations form a parent-child hierarchy but may also have non-hierarchical relationships such as trade routes, borders, rival claims, or secret passages. Do not force every relationship into a single parent tree.

### Organizations and factions
A faction is any named organization or collective: vampire clan, noble house, warrior order, guild, religious institution, political movement, mercenary company, tribe, academy, or secret society.
Suggested fields: stable ID, name, organization type, description, public reputation, symbols/colors, leadership, known members, headquarters, associated locations, goals, methods, resources, allies, rivals, enemies, origin/founding story, timeline events, visibility, tags, aliases, and provenance.
The system should not assume all organizations are political or territorial. A clan may be bloodline-based, a guild professional, an order ideological, and a secret society clandestine.

### Relationships between entities
World entities need explicit, typed relationships, not just free-text references. Examples include faction based in city, faction controls district, faction claims territory, factions allied/rivals/at war, character member of/born in/citizen of/serves/owes a debt to/was exiled by a faction, character originates from/lives in/visited/is wanted in a location, and NPC leads faction or resides in location.
Each relationship should have a stable ID, source and target entity, relationship type, optional start/end dates, visibility, status (active, historical, disputed, rumored, secret), notes, and provenance.
Relationships may be directional. One faction may consider another a rival while the other does not acknowledge the rivalry.

## Character belonging and campaign onboarding
During character creation or campaign joining, the player should be able to connect their character to the GM's world through guided, optional choices:
1. Choose or propose a place of origin.
2. Choose a faction, clan, house, order, guild, or other affiliation when appropriate.
3. Define the relationship: member, descendant, former member, ally, enemy, informant, fugitive, outsider, or custom.
4. Select a public-facing reason or write a private character motivation.
5. Review how the choice connects to the world and ask the GM for approval when campaign rules require it.

The GM may make choices required, optional, restricted, or unavailable. Players should be able to propose a custom origin or affiliation rather than being forced into an existing option. A GM may approve, reject, or ask for revision.
A character may have multiple simultaneous affiliations and may change them over time. Historical memberships should remain in the character's history rather than being overwritten.

### Example
A GM creates the city of Veymora and a vampire clan that has its seat there. The GM also creates Altera and the Jade Warriors, an order originating there.
A player making a character can choose to be born in Veymora, be a member or descendant of the vampire clan, have a debt to it, or be an outsider. The character may also have formerly belonged to the Jade Warriors of Altera, be wanted by one faction, and be protected by another.
These are examples of the data model, not predefined setting canon. The GM owns the actual names, facts, relationships, and permissions in their world.

## Player-facing context
When a player selects an affiliation or location, the character studio can display a GM-approved context card: what ordinary inhabitants know, public customs/symbols/reputation, known allies or rival groups, relevant places and NPCs, and what the chosen relationship means mechanically if anything.
Distinguish public lore, character-specific knowledge, GM secrets, and rumors. Do not reveal secret leadership, hidden motives, secret locations, or undisclosed faction relationships merely because a character is affiliated with an organization.

## Canon, drafts, and AI assistance
The GM World Studio should support structured manual creation first. Optional AI can help draft a faction, city, history, relationship map, or character-context summary, but generated material is a draft, never canon by default. The GM must review and approve publication. AI must not invent or silently alter relationships in the canonical world graph. Player-facing generation receives only public and explicitly authorized context. The GM can edit, reject, version, and restore drafts. The world remains fully usable with AI disabled.

## Permissions and ownership
- The GM owns campaign canon and decides what players can see or edit.
- Players own their character's personal narrative and may propose affiliations or origins.
- The GM can define allowed affiliation choices and approval rules for a campaign.
- Players cannot edit faction leadership, location control, public history, or other shared canon unless granted explicit permission.
- A character's private motivation or secret allegiance must not become public automatically.
- Every published change to shared world data should record actor, timestamp, and prior version.

## Rules-engine boundary
Worldbuilding is not itself a ruleset. A faction membership, homeland, clan heritage, or social status must not automatically grant a mechanical bonus.
If a campaign uses a background, feat, species trait, class feature, or house rule to represent an affiliation mechanically, that benefit must be defined in the relevant rules package or campaign rules module and validated there. The world graph stores the narrative relationship and references any separately defined mechanical grant; it must not invent mechanics.

## Suggested domain model
Core entity types: World, Campaign, WorldEntity (with typed subtypes or discriminated records for Location, Organization, Person, and Culture), WorldRelationship, WorldTimelineEvent, CharacterWorldLink, WorldContentVersion, and WorldVisibilityGrant.
Use stable IDs and explicit relationship types. Avoid storing all world structure as untyped JSON blobs or parsing relationships out of prose at runtime. Flexible custom fields may exist for campaign-specific details, but core identity, ownership, visibility, and relationship endpoints must remain typed and validated.

## Acceptance criteria
1. A GM can create, edit, archive, and connect locations and organizations.
2. A GM can associate a faction with a headquarters, territory, or multiple locations without requiring a one-to-one relationship.
3. A GM can define alliances, rivalries, conflicts, memberships, and other typed relationships.
4. A GM can choose which entity descriptions and relationships are public, player-specific, rumored, or secret.
5. A player can associate a character with a place and one or more organizations during or after character creation.
6. A player can propose a custom affiliation or origin when allowed by the GM.
7. The GM can approve, reject, or revise proposed character-world links.
8. Characters can retain historical affiliations and dated changes.
9. The character sheet can show relevant, approved world context without exposing GM-only information.
10. Narrative affiliation does not grant mechanical benefits unless an explicit rules/campaign feature defines them.
11. Worldbuilding and character affiliation work without AI or paid external services.
12. Changes to shared world canon are versioned and auditable.

## Delivery sequence
1. Define and validate platform-neutral domain contracts for world entities and typed relationships.
2. Add unit tests for entity ownership, relationship endpoints, directionality, dates, and visibility.
3. Add GM authoring flows for locations and organizations before building a visual relationship graph.
4. Add the character-world link proposal and GM approval flow.
5. Surface approved world context in the character studio and session UI.
6. Add optional AI drafting only after permission-scoped context retrieval is in place.

## Open product decisions
- Whether worlds are reusable across campaigns in the first public release or initially campaign-scoped.
- Whether the first visual editor is a graph, nested directory, map-linked index, or a combination.
- Whether player affiliations require GM approval by default or follow campaign-level configurable rules.
## Domain-contract implementation status

The first platform-neutral contract is now implemented in `packages/rpg-core/src/world-entities.ts`:
- Typed world entities (locations, organizations, people, cultures), directional relationships, and character-world links.
- Validation for stable unique IDs, world ownership, relationship endpoints, allowed relationship/status values, character-specific visibility, and ISO date ranges.
- A player-view projection filters GM-only content and relationships whose endpoints are not visible; character links are scoped to the viewer's character.
- Character links support proposed, approved, rejected, and historical states. This models the approval lifecycle but does not implement workflow, persistence, authentication, or authorization.

The visibility projection is a domain-level filter, not a security boundary. A future server must enforce permissions independently and must never send unauthorized canon to clients. Rumors are modeled as player-visible content with an explicit rumor status/visibility; campaigns may need finer-grained audience rules later.

## Timeline and historical changes

The domain model now includes append-only world timeline events. Events carry an in-world date, typed event kind, affected entity IDs, optional affected character IDs and relationship IDs, creator, and visibility. Supported event categories include founding/dissolution, alliances formed or ended, wars declared or ended, territory and leadership changes, membership changes, relationship closure, exile, and migration.

`appendWorldTimelineEvent` returns a new graph snapshot and retains prior events; `getWorldTimeline` sorts by in-world date while preserving insertion order for events on the same date. Player projections omit events that reference hidden entities and can scope events to affected characters. `endWorldRelationship` now closes an active relationship by setting its status to historical and recording an end date, while appending a linked `relationship-ended` event. It returns a new graph snapshot, preserves the previous snapshot, rejects repeated closure and invalid date ranges, and requires the caller to provide the event ID and wording. The player projection also hides timeline events that reference relationships the player cannot see; GM projections include all character-world links. These are domain contracts only: there is no persistence, approval workflow, server authorization, or durable audit store yet. The function handles relationship closure only; it does not infer or automatically rewrite other relationships when an alliance, war, leadership, or territory event is recorded.
