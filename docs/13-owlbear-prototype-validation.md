# Owlbear Companion Prototype Validation

## Purpose
Validate the first extension without changing any room, scene, token, character, or campaign data.

## Environment
- Node.js 20.19+ or 22.12+
- npm
- Current supported Owlbear Rodeo web app
- A test room with the extension enabled
- No paid hosting, external API key, or backend

## Build checks
Run from `apps/companion-owlbear`:

```bash
npm install
npm run build
npm run dev
```

The build must complete without TypeScript or Vite errors. The development server must expose `/manifest.json` and the application entry page.

## Manual smoke test
1. Open the local extension URL in the developer's own Owlbear Rodeo profile using the documented Add Extension flow.
2. Create a disposable test room and enable the extension.
3. Open the extension action.
4. Confirm the panel reports that the platform is connected.
5. With a scene open, confirm the scene status reports Ready.
6. Close or change the scene and confirm the status updates.
7. Change room permissions if possible and confirm the permission-entry count refreshes.
8. Open the extension URL directly outside Owlbear Rodeo and confirm the standalone preview appears.
9. Confirm the extension does not create, update, or delete any room or scene data.
10. Inspect browser console output for uncaught errors.

## Privacy checks
- No network request to a project backend should occur.
- No player names, character data, campaign data, or scene item contents should be read.
- No analytics or telemetry should be emitted.
- No credentials, secrets, or personal data should be written to logs.

## Expected limitations
- The local development server must remain running during local testing.
- Other players cannot use a developer's localhost URL from their own devices.
- A publicly hosted extension URL is a later distribution concern, not a requirement for the local proof of concept.
- This test plan does not establish extension-store verification or production readiness.

## Result record
Record date, browser, platform version if exposed, Node version, build result, each smoke-test result, and any console error. Do not mark the prototype complete until the live-room checks have been performed.
