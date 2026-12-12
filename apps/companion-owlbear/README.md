# Owlbear Companion Prototype

A minimal, read-only extension prototype for validating the official Owlbear Rodeo SDK lifecycle.

## Requirements

- Node.js 20.19+ or 22.12+
- npm
- A free Owlbear Rodeo account for in-platform testing

## Install dependencies

From this directory:

```bash
npm install
```

## Run locally

```bash
npm run dev
```

The Vite development server prints a local URL. In the Owlbear Rodeo profile, add an extension using the local manifest URL:

```text
http://localhost:5173/manifest.json
```

Create or open a room and enable the extension. The local server must remain running while testing.

## Build

```bash
npm run build
```

The production files are written to `dist/`.

## Scope and privacy

- Reads only scene readiness and the room permission list.
- Does not read player identities, character sheets, campaign records, or scene items.
- Does not write room metadata or scene data.
- Does not require an external backend, database, paid hosting, or API key.

## Known validation requirement

The repository source has not yet been built or executed against a live Owlbear Rodeo room. Verify dependency compatibility and SDK behavior locally before treating the prototype as validated.
