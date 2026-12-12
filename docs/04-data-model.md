# Initial Data Model

## Purpose
Define a first-pass domain vocabulary for campaigns, characters, rules, and tabletop sessions. This is conceptual and does not prescribe a final relational schema.

## Initial entities
| Entity | Responsibility |
|---|---|
| User | Account identity and preferences |
| Campaign | Persistent game group and shared settings |
| Session | Scheduled or completed play session |
| Character | Player or NPC character record |
| CharacterClass | Ruleset-specific class and progression |
| AbilityScore | Character ability value |
| Skill | Skill definition and character proficiency |
| Spell | Ruleset spell definition and character access |
| InventoryItem | Item instance owned or carried |
| Equipment | Equipped item and slot/state |
| Condition | Condition affecting an entity |
| CombatEncounter | Encounter state and participants |
| Combatant | Character or creature in an encounter |
| Map | Scene or tabletop map metadata |
| Token | Visual representation of an entity on a map |
| DiceRoll | Roll request and resolved result |
| GameEvent | Recorded state transition or user action |

## Relationship overview
A User may belong to multiple Campaigns. A Campaign contains Sessions and Characters. A Session may reference Maps and Encounters. A Character has ability scores, skills, inventory, equipment, and spell data. A CombatEncounter contains Combatants. A Token references an entity and a Map. GameEvents record relevant state changes.

These relationships require refinement for shared characters, guest users, NPC ownership, and cross-campaign reuse.

## Design requirements
- Use stable identifiers independent of display names.
- Store ruleset and ruleset version with rules-dependent records.
- Separate definitions from instances (for example, a spell definition from a character's prepared spell).
- Preserve source and license metadata for imported content.
- Model temporary effects with explicit duration and expiration semantics.
- Avoid storing derived values unless performance or historical snapshots require it.
- Define deletion and archival behavior before implementing destructive actions.

## Ruleset versioning
Rules-dependent records should identify a ruleset, such as dnd5e-2014, and a version or content revision.

## Open questions
Can characters be shared between campaigns? How should NPCs differ from player characters? Which data should be event-sourced? How should imported data preserve unknown fields? What is the minimum portable export format?