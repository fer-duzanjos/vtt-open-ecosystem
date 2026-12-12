# In-Session Learning Assistant

## Purpose

Provide an optional, beginner-friendly rules and tactics companion that players can talk to during a live session. It should help a new player understand the character sheet, action economy, spells, resources, and the consequences of choices without taking control of the character or slowing the table unnecessarily.

This is a teaching and decision-support feature, not an autonomous player, GM, or rules authority.

## Core experience

The assistant is available from the character sheet and a compact in-session chat/drawer. Players can ask natural-language questions such as:
- "What can I do on my turn?"
- "Can I move, cast this spell, and attack?"
- "What is the difference between a prepared spell and a spell slot?"
- "What does a 2nd-level spell mean?"
- "Which of my available spells could help this ally?"
- "Why can't I cast two leveled spells this turn?"
- "What breaks concentration?"

Answers should use the active ruleset, character sheet, current turn state, known resources, and visible encounter context. The assistant must identify when information is missing and ask a short clarifying question rather than inventing character options or battlefield facts.

## Teaching model

Offer two response depths:
1. **Quick help:** concise answer and immediate next step, suitable during initiative.
2. **Explain it:** a plain-language explanation with a small example and the relevant game terms.

Use progressive disclosure: explain unfamiliar terms on first use, provide optional deeper detail, and avoid overwhelming beginners with the entire rulebook. Respect the player's language preference and the campaign's rules edition.

## Rules concepts the assistant must teach

### Turn and action economy
Explain movement, action, bonus action, reaction, free object interaction, and limits on combining them. Distinguish what the character can do from what is currently available in the rules engine. Show remaining movement/actions when reliable turn-state data exists.

### Spell preparation, known spells, and spell slots
Keep these concepts visibly distinct:
- A prepared spell is a spell the character has selected and is allowed to cast under their class rules.
- A known spell is a spell the character knows under their class rules.
- A spell slot is a resource spent to cast many spells; it is not itself a spell and does not determine which spells are prepared.
- Spell level/circle describes a spell's power tier. Slot level describes the resource expended. Some spells can be cast using a higher-level slot and may gain an additional effect.
- Cantrips normally do not consume spell slots.
- Class-specific exceptions and different spellcasting models (including Pact Magic) must be explained from the active ruleset, not flattened into one generic rule.

The assistant should show the player's available spells grouped by cantrip and spell level, with prepared/known status, casting time, range, components, duration, concentration, ritual status where applicable, and eligible slot choices when those facts are available.

### Choosing a spell
Explain likely use cases, targets, range, area, action cost, concentration, duration, saving throw or attack roll, and resource cost. Compare options against the current situation only when the assistant has enough encounter context. Clearly separate tactical suggestions from guaranteed outcomes.

### Resources and ongoing effects
Explain current/max uses, spell slots, recovery timing, concentration, conditions, forms, and class resources. Warn when an action would consume a limited resource or replace/end an active state.

## Context and permissions

Use only information the player is allowed to see:
- The player's own character sheet and resources.
- Public rules data for the campaign's selected ruleset.
- Public encounter state and map information visible to that player.
- Campaign-specific house rules that have been published to players.

Never include GM-only notes, unrevealed NPC motives, hidden traps, secret map areas, private notes belonging to another player, or other restricted campaign information in the prompt or answer. Context retrieval must enforce permissions before AI generation, not rely on the model to ignore secrets.

## Safety and trust

- Rules-engine results are authoritative for automated calculations; AI explanations are not.
- Cite or link the relevant rule reference/feature description in the UI where available.
- Label uncertain, edition-dependent, table-dependent, and GM-adjudicated rulings.
- Never silently change a character sheet, spend a resource, cast a spell, move a token, or submit an action.
- Present proposed actions as previews; the player confirms any mechanical action.
- The GM remains the final authority for ambiguous rules and table rulings.
- Do not invent spell slots, prepared spells, spell effects, action availability, targets, distances, or line of sight.
- Make the assistant optional, disableable, and usable without AI configured.

## UX requirements

- One-tap access from the active character sheet and turn panel.
- Suggested prompts based on current context, such as "Explain my bonus actions" or "Compare my healing spells".
- A compact answer during combat; deeper explanation can expand without covering the map.
- Highlight the relevant sheet field or spell card when possible.
- Explain why an option is unavailable (wrong action type, not prepared, no slot, range, concentration, resource depleted, etc.) when the engine can identify the reason.
- Beginner-friendly glossary and repeatable mini-lessons; never shame the player for asking basic questions.
- Support mobile screens, screen readers, and localization.

## Architecture

- Build a rules-context service over typed RPG Core and ruleset APIs; do not ask the model to calculate authoritative outcomes from raw prose.
- Retrieve only the minimum permission-scoped context needed for each question.
- Use structured character/turn/spell data as grounding and return references to the source records used.
- Keep provider adapters separate from the rules engine.
- Support deterministic, non-AI help for common questions and tooltips; AI handles natural-language questions and explanations.
- Log only what is necessary under explicit privacy/retention settings; do not use private campaign content for model training by default.
- Expose estimated usage/cost before any metered hosted AI request. No bundled paid API or surprise charges.

## Delivery sequence

1. Build a deterministic rules glossary and beginner explanations for action economy, spell preparation, spell slots, spell levels, concentration, and rests.
2. Add character-sheet contextual help and spell-card explanations using structured data.
3. Add "what can I do now?" from the active turn and current character resources.
4. Add spell comparison and situational suggestions with explicit uncertainty and source links.
5. Add optional natural-language AI chat with permission-scoped retrieval and provider/cost controls.
6. Add onboarding lessons and user-controlled learning preferences.

## Acceptance criteria

- A new player can distinguish prepared/known spells from spell slots and spell levels using examples from their own sheet.
- A player can ask what actions are available on their turn and receive only options supported by the current character and reliable turn data.
- Spell suggestions explain action cost, range, concentration, duration, target and resource consequences when known.
- The assistant does not reveal hidden GM information or another player's private data.
- It never executes a game action or spends a resource without explicit player confirmation.
- It labels uncertainty and routes ambiguous rulings to the GM.
- Core explanations remain available when AI is disabled.


## Character-specific eligibility and progressive feature unlocks

The assistant must be character-aware, not merely rules-aware. It must never present a generic action-economy option as something the player can use unless the character actually has a legal way to take it.

- Derive available actions from the character's current class levels, features, subclass, feats, equipped items, active states, resources, conditions, and the current ruleset.
- Show the bonus-action section only when the character has at least one currently available bonus-action option. If there are no eligible options, omit the section rather than implying that a bonus action is a mandatory or automatically granted ability.
- Apply the same rule to reactions, special movement modes, extra attacks, spellcasting options, and limited-use features: show only options the character has actually acquired and can currently use.
- Distinguish **not yet learned/unlocked** from **learned but currently unavailable** (for example, resource depleted, condition prevents use, wrong timing, or prerequisite not met).
- Use class and character progression metadata to unlock future options at the correct level. A feature preview may explain what the character can gain later, but it must be clearly separated from the current-turn action list.
- When the player asks "Do I have a bonus action?", answer from their current feature and spell data. Do not infer that every character automatically has a specific bonus-action ability just because the action economy includes that category.
- If the character sheet or feature data is incomplete, say that the assistant cannot verify the option; do not fabricate an ability.

### Acceptance tests for character-aware suggestions

- A character with no acquired bonus-action feature or eligible bonus-action spell receives no suggested bonus-action action.
- A character with a bonus-action feature sees that option only when its prerequisites and resource conditions are satisfied.
- A feature unlocked at a later level is not shown as currently usable before that level.
- A learned feature with depleted uses is identified as owned but unavailable, not as unlearned.
- Generic rules explanations may explain what a bonus action is, but must explicitly distinguish the concept from the character's available options.


## First rules-domain implementation

The D&D 5e (2014) package now includes `resolveCharacterOptions` in `packages/dnd5e-2014/src/character-options.ts`.

It resolves explicitly acquired character options against class/character-level requirements, current temporary restrictions, and resource-pool availability. Each option is classified as:
- `available`: eligible to be suggested now;
- `resource-depleted`: acquired, but its required resource has no uses remaining;
- `temporarily-unavailable`: acquired, but a supplied current restriction prevents use or required resource data is unavailable;
- `not-unlocked`: not acquired or its level prerequisite has not been met.

The resolver builds action-cost groups only from currently available options. Empty groups are omitted, so the UI must not show an empty bonus-action or reaction section. Generic rules education can still explain what those action categories mean, but turn recommendations must be based on this resolved character-specific list.

This is a foundational resolver, not yet a complete feature catalogue or a full encounter-state evaluator. The caller must supply the acquired options and reliable current restrictions/resources; the resolver deliberately does not infer class features from class name alone.


## Spell access and slot eligibility resolver

The D&D 5e (2014) package now includes a first structured spellcasting model in `packages/dnd5e-2014/src/spellcasting.ts`.

It keeps separate records for:
- spell access (`known`, `prepared`, `spellbook`, or `always-prepared`);
- spell level (including level 0 cantrips);
- ordinary spell-slot pools and Pact Magic pools;
- current ability to cast spells (for example, while a form or condition prevents casting).

`resolveSpellCast` determines whether a recorded spell is accessible, prepared where required, and has an eligible slot pool. It permits a higher-level slot to cast a lower-level spell, never requires a slot for a cantrip, and distinguishes an unprepared spellbook entry from an exhausted slot pool. It returns eligible pool IDs and slot levels but does not spend a slot; spending remains an explicit, separately confirmed game action.

This is deliberately a resource-eligibility foundation, not a complete class spellcasting implementation. The caller must supply authoritative class-specific access/preparation data and slot pools. Preparation limits, spell-known progression, ritual rules, slot recovery, multiclass slot calculations, and Pact Magic interaction still require dedicated rules resolvers and tests. The UI must not infer that a character can cast a spell merely because its name appears in a spellbook or compendium.


## Multiclass spell-slot progression foundation

The D&D 5e (2014) package now includes `getMulticlassSpellSlotProgression` in `packages/dnd5e-2014/src/multiclass-spell-slots.ts`.

It calculates ordinary multiclass Spellcasting slots from explicitly supplied class contributions:
- full caster levels count in full;
- half-caster levels contribute half, rounded down;
- third-caster levels contribute only when the caller confirms the character has the relevant subclass feature;
- classes with no ordinary Spellcasting progression contribute zero;
- Warlock Pact Magic is kept outside this calculation and remains a separate pool.

The result contains the effective caster level and slot counts by spell level. This function does not determine whether a class feature is acquired, spells are prepared/known, or Pact Magic slots can be combined for a particular cast. Those remain separate responsibilities. Class progression metadata must supply the correct contribution type for the active ruleset.
