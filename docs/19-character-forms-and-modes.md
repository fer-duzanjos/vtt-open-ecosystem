# Character Forms, Modes, and Alternate States

## Status
Product requirement for the independent VTT and shared character domain model.

## Product goal
A player should not need to create and maintain a separate character sheet every time one character changes form, enters a temporary mode, activates a class feature, or uses a rules-defined alternate stat profile.

The character has one canonical identity and one primary sheet. Alternate forms and modes are attached to that character and can be activated, inspected, and reverted without duplicating the character.

## Terminology
- **Form:** an alternate physical or creature profile, such as a druid's Wild Shape or a spell-induced transformation.
- **Mode:** a temporary rules state that modifies selected capabilities or values without replacing the character's full profile, such as a barbarian's Rage.
- **Loadout:** an alternate equipment or prepared-ability configuration where supported.
- **Active state:** the currently applied form or mode, including its source, duration, resource cost, and rules effects.

A barbarian enters Rage; a bard does not have the standard Rage class feature. The model must be generic enough for many classes and features without conflating their rules.

## One character, multiple profiles
The character record remains canonical and owns:
- Identity, biography, player ownership, campaign membership, and stable character ID.
- Base ability scores, class levels, proficiency, features, skills, saving throws, and progression.
- Persistent inventory, resources, spellcasting data, and campaign relationships.

Optional alternate profiles are stored as structured data linked to the same character:
- Display name and visual/token appearance.
- Source feature or effect that grants the form.
- Ruleset and rules version.
- Explicit replacement values and modifiers.
- Actions, attacks, movement modes, senses, size, and other supported statistics.
- Resource cost, activation requirements, duration, and ending conditions.
- Whether equipment, carried items, spells, and other capabilities remain available.
- Provenance and whether the profile is built-in, imported, or custom.

Do not copy the whole character into a second independent sheet. Store only the alternate profile and the explicit differences from the base character.

## Rules-aware activation
1. The player opens a Forms and Modes control on the character sheet.
2. Available options are filtered by the character's class features, spells, permissions, resources, and campaign rules.
3. The player selects a form or mode and sees a preview of changes before activation.
4. The rules engine validates prerequisites and spends the appropriate resource only when activation is confirmed.
5. The sheet, token projection, action list, movement, and relevant derived statistics update from the active state.
6. The UI clearly indicates the active form/mode, remaining duration, concentration or other dependency, and how to end it.
7. Reverting restores the base profile and reconciles temporary state according to the rules; it must not erase unrelated conditions, damage, resources, or inventory changes.

## Multiple active effects and precedence
- Support compatible modes stacking where rules permit.
- Ruleset data defines whether an effect replaces a statistic, adds a modifier, grants an option, suppresses an option, or overrides a capability.
- Do not assume all active effects stack additively.
- Conflicting effects require explicit rules resolution or a clear user/GM decision; never silently choose an arbitrary value.
- Track source and expiry for every applied modifier so ending one effect removes only its own contribution.
- Preserve damage and conditions across transformations according to the ruleset's explicit transition policy.

## D&D 5e (2014) initial use cases
The initial ruleset should validate the model against:
- Druid Wild Shape: selectable beast forms linked to the druid's character, with rules-defined replacement statistics and retained character information handled explicitly.
- Polymorph and similar transformations: temporary alternate stat profiles with spell duration and ending conditions.
- Barbarian Rage: a mode that applies its defined benefits, restrictions, resource use, and duration without creating another sheet.
- Other class features and temporary states that alter movement, senses, attacks, defenses, or available actions.

The rules engine must use the 2014 rules data for this package and must not silently import revised 2024 wording.

## Token and sheet integration
- The token can change appearance when a form is active, while preserving stable character identity and ownership.
- HP and other values that change according to a transformation must follow the ruleset's transition rules and remain synchronized with the canonical character state.
- The token HUD and sheet must show the active form/mode and any important expiry or resource information.
- A player may switch the token's local visual presentation without changing the active mechanical form.
- Independent creature tokens created from a form are a separate, explicit operation; they must not be the default transformation workflow.

## User experience
- A compact selector on the sheet, with clear labels and visual previews.
- Show only options currently available, with an optional library to inspect unavailable forms.
- One-tap activate, end, and revert controls on mobile.
- Before/after comparison for statistics that change.
- Fast access to commonly used forms, favorites, and recent selections.
- The GM can allow, restrict, or customize forms and modes for a campaign.
- Custom forms are editable structured profiles, not screenshots or duplicated character sheets.

## Data integrity and synchronization
- Use stable IDs for character, form profile, active effect, source feature, and token.
- Record activation and deactivation as auditable domain events.
- Make transitions idempotent and safe under reconnect or duplicate messages.
- Use revision checks for concurrent sheet/token edits.
- Keep mechanical state separate from visual presentation preferences.
- Preserve active state through scene changes and reconnects where the effect's rules duration requires it.

## Acceptance criteria
1. A druid can activate a prepared/available Wild Shape form from the same character sheet without creating another character.
2. The active form updates the token presentation and relevant sheet statistics.
3. Reverting restores the correct base profile without losing unrelated damage, conditions, or inventory changes.
4. A barbarian can activate and end Rage as a mode without duplicating the character.
5. Multiple effects obey explicit ruleset stacking and precedence rather than generic additive math.
6. Every modifier has a source and can be removed without clearing unrelated effects.
7. Resource costs, duration, and ending conditions are visible and rules-validated.
8. The GM can configure campaign permissions and custom forms.
9. Mobile users can activate and revert a form with touch-friendly controls.
10. The same character identity, ownership, and linked-token relationship remain intact across transformations.

## Architectural boundary
The RPG Core stores generic form/mode state and applies structured transitions. The D&D 5e (2014) package defines the actual Wild Shape, Rage, spell, and class-feature rules. The UI and token renderer display the result but do not independently calculate rules.
