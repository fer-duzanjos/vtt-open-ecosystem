# Product Inspiration Review: Character Sheets, Token Preparation, and VTT Workflows

**Status:** Research notes and product hypotheses, not implementation commitments.  
**Reviewed:** 2026-12-12

This document records three community-discovered references. The goal is to learn from their product problems and workflows without copying their visual identity, code, proprietary content, or assuming that every advertised capability is independently verified.

## 1. Dossiê — automated, cinematic character sheets

**Reference:** https://dossie.cildum.workers.dev/?mudar=volta  
**Additional public context:** https://ilvro.github.io/Dossie/

The supplied Dossiê URL returned only a loading state during this review, so a full hands-on inspection was not possible. Public posts by its creator describe automated and cinematic character sheets for Ordem 1 and Ordem 2, and mention that custom/homebrew abilities can be added through an edit mode even when they are not yet part of the guided character-creation flow.

### Ideas worth exploring
- Character sheets can be more than static forms: they can present rules and character identity in a themed, cinematic way.
- Guided creation and post-creation editing are distinct workflows. A feature that is unavailable during the wizard may still be possible in an editor; the product should make that distinction discoverable.
- Custom abilities and homebrew content should be considered first-class extension points, not only fields hidden in an advanced edit mode.
- Navigation must remain recoverable: users should always understand how to return from a sheet or cinematic presentation to selection and editing.

### Cautions
Public feedback surfaced mobile navigation, scrolling, return navigation, character creation, and image upload issues. These are individual reports, not proof that the product is broadly unusable. They are useful test cases for our own mobile-first acceptance criteria.

## 2. VTT Token Studio — focused token-preparation utility

**Reference:** https://vtttoken.com/

The public page describes browser-local token creation and export. Visible capabilities include portrait upload/paste, live battlemap preview, faction ring colors, badge text, zoom/rotation/ring controls, multiple border styles, top-edge transparent pop-out, encounter tray, batch exports, PNG/WebP sizes, and printable sheets. The site states that artwork processing remains in the browser and that basic single-token exports are free.

### Ideas worth exploring
- A small, focused preparation tool can save meaningful GM time without requiring the full VTT to be open.
- Preview tokens against a grid at realistic tabletop scale before export.
- Support encounter-level batch workflows: duplicate, number, label, organize, and export groups of tokens.
- Make faction/party identity visually configurable per token.
- Treat transparent foreground layers and printable output as useful interoperability features.
- Browser-local processing is a strong privacy and low-infrastructure option for suitable image operations.

### Cautions
- Keep exports portable and usable in other tools; do not lock generated assets to our own VTT.
- Batch processing, high-resolution exports, and print layout should be evaluated against implementation cost and actual demand.
- Local processing is not a substitute for validating file type, image dimensions, memory use, or safe import handling.

## 3. Dice Driven VTT — integrated tabletop workflow

**Reference:** https://vtt.dicedriven.com/

The public site presents an integrated desktop tabletop with campaigns, rooms, local libraries, character sheets, map preparation, tactical tools, system management, and community/marketplace concepts. It describes Steam Lobby or local-network multiplayer, campaign preparation, scenes and layers, map/NPC galleries, a campaign notebook, lighting, walls, elevation, weather, portals, guided character creation, system-specific sheets, dice history, and modular system definitions. Its public positioning emphasizes low recurring costs and reduced setup before play. The page also describes a Windows installer and a Steam-dependent connection flow.

### Ideas worth exploring
- Organize the product around distinct but connected workspaces: library, campaigns, live rooms, character sheets, and system/rules management.
- Make campaign preparation and live play connected views of the same campaign data.
- Provide a quick path from opening the app to rolling the first die; advanced tools should not obstruct the basic session flow.
- Build map editing as composable capabilities: layers, terrain, walls, lighting, elevation, weather, portals, and player preview.
- Treat the ruleset as data and behavior that can be packaged, shared, imported, and exported, rather than hard-coding every system into the interface.
- A built-in learning center and contextual tutorials can reduce the learning curve of a feature-rich application.
- A marketplace/community ecosystem may be valuable later, but it creates moderation, licensing, payments, and trust costs and should not be an early dependency.

### Cautions
- A desktop-first architecture and Steam-dependent networking are not automatically suitable for a browser-first, mobile-first, free-first project.
- P2P/local networking changes connectivity, host availability, privacy, and support requirements; it should be evaluated as an architecture option, not adopted by default.
- Marketplace and account ecosystems are long-term product commitments, not prerequisites for a useful tabletop.

## Cross-reference: implications for VTT Open Ecosystem

| Product area | Inspiration | Potential direction | Priority |
|---|---|---|---|
| Character experience | Dossiê | Themed, rules-aware sheets; guided creation plus recoverable editing; explicit homebrew extension points | High |
| Token preparation | VTT Token Studio | Standalone browser-local token editor, grid preview, faction styling, encounter batches, portable exports | Medium |
| Campaign workspace | Dice Driven VTT | One campaign hub connecting prep, library, scenes, characters, and live rooms | High |
| Map tooling | Dice Driven VTT | Modular layers and environmental systems with a player-view preview | Medium |
| Rules extensibility | Dice Driven VTT + Dossiê | System packages, custom abilities, and validated import/export contracts | High |
| Onboarding | Dossiê + Dice Driven VTT | Guided workflows, contextual help, clear back navigation, mobile usability tests | High |
| Privacy and cost | VTT Token Studio + Dice Driven VTT | Local-first operations where practical; transparent limits; no paid infrastructure by default | High |

## Relationship to existing project work

- The existing RPG Core and separate rules packages remain the foundation; these references do not justify merging D&D 2014 and 2024 rules.
- The worldbuilding model in [Campaign World Entities and Character Belonging](27-campaign-world-entities-and-character-belonging.md) can eventually feed character sheets with origins, affiliations, and campaign-specific knowledge.
- The character creation/import pipeline should accommodate native creation, imported data, and GM-approved homebrew without executing user-supplied scripts.
- The mobile-first UX and privacy/security documents remain constraints for any feature inspired here.

## What this review does not decide

This review does not commit us to a desktop app, Steam networking, marketplace, monetization, cinematic sheet renderer, token editor, or any particular visual design. It does not establish that the three references are open source or that their implementation details may be reused. Any future integration must use documented and authorized interfaces.

## Source limitations

- Dossiê: the supplied page exposed only a loading state in this review; the product summary relies on publicly indexed creator posts and community feedback.
- VTT Token Studio: feature descriptions and privacy claims are taken from its public product page, not an independent security audit.
- Dice Driven VTT: capabilities and architecture are taken from its public product page; this is not an independent performance or network test.
