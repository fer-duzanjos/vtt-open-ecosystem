# Localization and Language Support

## Required launch languages
The product must support these three complete interface locales:
- English (en)
- Brazilian Portuguese (pt-BR)
- Mexican Spanish (es-MX), consistently using the **tú** form.

Localization is a launch requirement for the companion and independent VTT, including mobile layouts, character sheets, campaign tools, notifications, onboarding, settings, and error messages. It is not a later polish task.

## Spanish variant: es-MX
Use natural, contemporary Mexican Spanish and address the user with **tú**:
- Use tú, te, ti, tu, and verb forms such as puedes, tienes, quieres, crea, elige, and guarda where grammatically appropriate.
- Do not use voseo (vos, tenés, podés).
- Avoid defaulting to formal usted/ustedes when addressing an individual user. Use ustedes for plural audiences where natural.
- Prefer terminology familiar to tabletop role-playing communities in Mexico. Maintain a reviewed glossary for rules terminology and UI labels.
- Avoid mechanical word-for-word translations from English when a natural Mexican expression exists.

## Localization architecture
- Use stable translation keys; do not embed user-facing strings directly in UI components.
- Keep locale resources separate from application logic and rules packages.
- Use a standard message format with plural/select support (ICU MessageFormat or an equivalent mature library).
- Provide typed translation keys and automated checks for missing/unused keys where feasible.
- Set a predictable fallback locale (English) for missing translations, but treat missing pt-BR or es-MX strings in release-critical UI as defects.
- Allow users to select their language manually and persist the preference to their account; provide a device/browser-language suggestion on first launch without silently overriding an explicit choice.
- Support language changes without requiring a full page reload where feasible.
- Use locale-aware formatting for dates, times, numbers, decimals, percentages, and currency. Store canonical timestamps and numeric values; format them only at the interface boundary.
- Support Unicode, accents, ñ, and text expansion. Avoid fixed-width controls that clip translated labels.
- Ensure responsive layouts remain usable when translations are longer than the English source.
- Keep campaign-authored content, character names, player messages, and GM-written lore in their original language unless a user explicitly requests translation. UI localization must not silently translate player-authored content.
- Provide accessible language names and labels in the language being selected (English, Português (Brasil), Español (México)).

## Translation quality and workflow
- English is the source language for product UI keys unless a future ADR chooses otherwise.
- pt-BR and es-MX translations should be reviewed by fluent speakers; machine translation can propose drafts but must not be treated as final review.
- Maintain a shared glossary for D&D rules terms, common VTT actions, accessibility labels, and campaign terminology.
- Keep rules calculations independent from display language. Rules data should use stable identifiers; localized labels and descriptions belong in locale resources.
- Include translator context for ambiguous short labels and placeholders.
- Preserve interpolation variables, markup, plural rules, and keyboard/accessibility semantics during translation.
- Never concatenate sentence fragments to construct translated sentences; use complete translatable messages.

## Acceptance criteria
1. A user can choose English, Brazilian Portuguese, or Mexican Spanish from settings and onboarding.
2. The selected locale is applied consistently across companion and standalone VTT surfaces.
3. es-MX addresses an individual player with tú forms and contains no voseo in reviewed UI strings.
4. Critical gameplay flows (join session, map controls, character sheet, dice, chat, inventory, initiative, GM controls) are fully available in all three locales.
5. Changing locale does not alter character data, campaign canon, or rules calculations.
6. Dates, times, numbers, and currencies use the selected locale's conventions.
7. Long translations do not clip or break mobile layouts.
8. Automated tests detect missing critical translations and invalid message placeholders.
9. User-authored campaign content is not translated without explicit action.

## Delivery sequence
- Define locale IDs, translation key conventions, message format, and glossary before building substantial UI.
- Include en, pt-BR, and es-MX resource files from the first interface vertical slice.
- Add automated completeness checks to CI as translation files grow.
- Review es-MX for consistent tú conjugation and Mexican vocabulary before each release.
- Add broader community translation contribution workflow after the three launch locales are stable.
