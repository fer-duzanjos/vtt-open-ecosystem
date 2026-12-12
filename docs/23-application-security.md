# Application Security Baseline

## Status and intent

This document establishes mandatory security requirements for the VTT Open Ecosystem. Security is a product requirement, not a final hardening task. The project is developed with AI assistance, so generated code, generated documentation, and suggested dependencies are treated as untrusted proposals that require review and tests.

This is an engineering baseline, not a claim that the repository has undergone a professional penetration test or that the application is currently production-secure.

## Reference frameworks

- OWASP Top 10:2025 — web application risks.
- OWASP API Security Top 10:2023 — API authorization, authentication, resource consumption, SSRF, and unsafe API consumption.
- OWASP Top 10 for LLM Applications — prompt injection, insecure output handling, sensitive information disclosure, supply chain, excessive agency, and overreliance.
- NIST SP 800-218 (SSDF) — secure software development practices.

## Threat model and trust boundaries

The application must assume that the following inputs are untrusted:
- Player and GM text, chat messages, names, notes, handouts, and campaign content.
- Uploaded character sheets, PDFs, images, archives, and imported structured data.
- Third-party extension data and external API responses.
- AI prompts, retrieved context, model output, and tool results.
- Browser clients, WebSocket messages, identifiers, and client-side state.

Security boundaries:
1. User/account boundary.
2. Campaign/room boundary.
3. GM, player, spectator, and service-role boundary.
4. Character, token, map, journal, and asset ownership boundary.
5. Browser/client versus server boundary.
6. AI model versus deterministic application services.
7. Uploaded file parser versus the rest of the application.
8. Integration adapter versus external platform.

## Mandatory controls

### 1. Authentication and authorization

- Deny by default; grant the minimum permissions required.
- Enforce authorization on the server for every request and every object identifier. Never rely on hidden UI controls.
- Scope every campaign resource to a campaign/tenant identifier and verify membership before read, write, export, delete, or realtime subscription.
- Check both object-level and property-level permissions. A player may edit their own character fields but must not edit GM-only notes, campaign canon, another player's character, or privileged state.
- Treat role names supplied by clients as untrusted. Resolve roles from authenticated server-side membership.
- Use secure, revocable sessions; rotate session identifiers after authentication and privilege changes.
- Protect state-changing cookie-authenticated requests against CSRF. Configure CORS with explicit trusted origins; never use wildcard origins with credentials.
- Add automated tests for cross-campaign access, guessed IDs, role escalation, mass assignment, and unauthorized field updates.

### 2. Data protection and privacy

- Collect only data required for the feature.
- Keep passwords, API keys, signing keys, and provider credentials out of source code, browser bundles, prompts, logs, and committed configuration.
- Use a managed secret store or deployment environment secrets when a server exists; rotate exposed credentials.
- Use TLS for network traffic and modern authenticated encryption for sensitive data at rest when persistence is introduced.
- Define retention and deletion behavior for accounts, campaigns, uploaded files, AI requests, logs, and backups.
- Do not send character sheets, private campaign notes, or player data to third-party AI/OCR services by default. Require explicit configuration and disclose the data flow.
- Never expose GM-only secrets through client payloads and then hide them in the UI.

### 3. Injection and browser security

- Render user and imported text as text by default. Avoid unsafe HTML insertion; if rich text is required, use a maintained allowlist sanitizer.
- Validate and encode output for its actual context: HTML, attributes, URLs, CSS, SQL, shell, and logs.
- Use parameterized database queries and schema validation at API boundaries.
- Apply a restrictive Content Security Policy, secure headers, and safe URL/protocol allowlists when the deployable web application is introduced.
- Do not allow user content to create script URLs, executable templates, event handlers, or arbitrary iframe origins.
- Keep secrets and authorization decisions out of frontend code.

### 4. File import and parsing

- Validate file type by content/signature, not filename or browser-provided MIME type alone.
- Set strict limits for file size, page count, image dimensions, decompression ratio, parser time, memory, nesting depth, and extracted text length.
- Parse in an isolated process or sandbox with no network access and no access to application secrets.
- Reject executable formats and active content; do not execute PDF JavaScript, macros, embedded files, scripts, or imported formulas.
- Treat OCR and parser output as untrusted text. Sanitize it before rendering and validate every mapped field against a versioned schema.
- Do not fetch arbitrary URLs embedded in an imported file. If remote assets are ever supported, use an explicit allowlist and SSRF protections.
- Keep imports as drafts until a user reviews field mappings and confirms creation. Unknown or ambiguous values must never be silently guessed.
- Delete temporary uploads and intermediate artifacts according to a documented retention policy.
- Test malformed, oversized, encrypted, corrupted, polyglot, and adversarial files.

### 5. Realtime, multiplayer, and API security

- Authenticate WebSocket connections and authorize each room subscription and each event, not only the initial connection.
- Validate message schemas, payload sizes, rates, sequence/revision numbers, and allowed event types.
- Derive sender identity and permissions from the authenticated connection; ignore client-supplied owner or role fields.
- Prevent replay, duplicate application, stale writes, and cross-room broadcasts.
- Apply per-account, per-IP, per-room, and per-operation rate limits with bounded queues and backpressure.
- Protect against resource exhaustion, enumeration, SSRF, and unsafe consumption of third-party APIs.
- Return generic client errors; keep sensitive diagnostics in access-controlled server logs.

### 6. AI-specific controls

- AI output is untrusted data, never executable instructions or authority.
- Separate system policy and authorization logic from model prompts. A prompt is not an access-control mechanism.
- Treat direct and indirect prompt injection in user messages, PDFs, campaign documents, web pages, images, retrieved text, and tool results as expected threats.
- Enforce permissions in deterministic application code before every tool call and before returning retrieved content.
- Give AI the minimum scoped tools and data needed for the current task. No unrestricted database, filesystem, network, shell, account, or campaign-admin access.
- Require explicit user confirmation for consequential actions such as publishing campaign canon, changing permissions, deleting data, sending messages, or spending money.
- Validate structured model output against strict schemas, allowed enums, length limits, and business rules before use.
- Do not place secrets, access tokens, hidden GM information, or private player data in prompts unless strictly necessary and authorized.
- Add prompt-injection, data-exfiltration, cross-campaign leakage, unsafe tool-call, malformed-output, and excessive-cost tests.
- AI-generated worldbuilding and character content remains a draft until reviewed and approved by an authorized user.

### 7. Dependencies and software supply chain

- Keep dependencies minimal and prefer maintained open-source packages.
- Review new dependencies for maintenance, provenance, license, install scripts, transitive dependencies, and known vulnerabilities.
- Use lockfiles and reproducible installs for deployable applications.
- Automate dependency update proposals and dependency vulnerability review.
- Pin GitHub Actions to immutable commit SHAs before production use; major-version tags are convenient but mutable.
- Do not run untrusted pull-request code with privileged secrets or write permissions.
- Use least-privilege workflow permissions and separate build/test jobs from deployment credentials.
- Review generated code and dependency changes; passing tests does not establish security.

### 8. Logging, errors, and resilience

- Log security-relevant events: authentication failures, permission denials, role changes, exports, deletion, suspicious rate patterns, and administrative actions.
- Never log passwords, session tokens, API keys, full private character sheets, or hidden campaign notes.
- Protect logs from unauthorized access and tampering; define retention and alerting thresholds.
- Fail closed when authorization, validation, or policy checks fail.
- Handle exceptional conditions without leaking stack traces, secrets, or internal identifiers to clients.
- Use backups and test restoration before persistent campaign data is considered reliable.

### 9. Game-specific privacy and authorization

- GM-only information is server-side private data, not merely a hidden UI panel.
- Players can read only campaigns they belong to and resources shared with their role.
- Character owners control their character's private notes and editable fields; GMs receive only the permissions defined by campaign policy.
- Token visibility, ownership, and mechanical state are distinct permissions.
- Local accessibility preferences (hide tokens, reduce particles, motion settings) must not modify shared campaign state.
- Exports must apply the same authorization policy as ordinary reads and must not include hidden secrets by default.

## Secure development gates

Before a feature is merged:
1. Identify assets, actors, trust boundaries, sensitive data, and abuse cases.
2. Define server-side authorization and validation rules.
3. Add positive and negative tests, including unauthorized attempts.
4. Review dependency and workflow changes.
5. Run build, unit tests, static analysis, and dependency checks.
6. Review generated code manually; AI output is not trusted evidence.
7. Document residual risks and any intentionally deferred control.

Release-blocking findings:
- Cross-user or cross-campaign data access.
- Unauthorized privilege escalation or GM-secret disclosure.
- Remote code execution, stored/reflected XSS, SQL/command injection, or exploitable SSRF.
- Authentication/session compromise.
- Unsafe file parsing that can execute content or escape resource limits.
- AI tool execution outside the caller's permissions.
- Unbounded resource consumption that can materially disrupt the service.

## Current repository posture

Implemented in this security baseline change:
- Written threat model and mandatory controls.
- GitHub Actions CodeQL analysis workflow.
- Dependency review on pull requests.
- Dependabot update configuration for npm and GitHub Actions.
- Private vulnerability reporting guidance in SECURITY.md.

Not yet implemented or verified:
- No production authentication, backend, database, file parser, AI provider, or multiplayer server currently exists in the repository.
- No penetration test or independent security audit has been performed.
- Current companion is a read-only diagnostic prototype; its limited scope is not evidence that future features are secure.
- Security scans must run in GitHub Actions before their results can be evaluated. A workflow file alone does not prove that a scan passed.

## References

- OWASP Top 10:2025: https://top10.owasp.org/
- OWASP API Security Top 10:2023: https://api-security.owasp.org/editions/2023/en/0x10-api-security-risks/
- OWASP Top 10 for LLM Applications: https://owasp.org/www-project-top-10-for-large-language-model-applications/
- NIST SP 800-218 SSDF: https://csrc.nist.gov/pubs/sp/800/218/final
- GitHub dependency review: https://docs.github.com/en/code-security/supply-chain-security/understanding-your-software-supply-chain/about-dependency-review
- GitHub CodeQL: https://docs.github.com/en/code-security/code-scanning/introduction-to-code-scanning/about-code-scanning-with-codeql
