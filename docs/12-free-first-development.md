# Free-First Development and Operations

## Policy
The project is a personal, non-commercial ecosystem. Prefer free and open-source tools, free local workflows, and free tiers that do not require a payment method. Do not introduce a paid service or recurring cost without documenting why it is necessary and asking for approval.

"Free tier" does not mean unlimited or guaranteed permanent availability. Record quotas, inactivity policies, bandwidth limits, and provider lock-in before depending on a hosted service.

## Initial development stack
| Need | Initial choice | Cost posture |
|---|---|---|
| Source control and collaboration | GitHub public repository | Free plan |
| Editor | Visual Studio Code | Free |
| Runtime | Node.js | Open source |
| Package manager | npm | Included with Node.js |
| Extension SDK | `@owlbear-rodeo/sdk` | Open-source MIT SDK |
| Build tool | Vite | Open source |
| Language | TypeScript | Open source |
| Tests | Vitest when domain modules are introduced | Open source |
| Extension development | Local Vite server | Free; no hosting required |
| CI build | GitHub Actions on this public repository | Free for public-repository standard runners, subject to current platform terms |

## Hosting policy
Use local development first. A hosted extension URL is only needed when sharing or installing the extension outside the developer's local environment. Evaluate free static hosting such as GitHub Pages or Cloudflare Pages before any paid hosting. Confirm current limits and deployment requirements before selecting one.

Do not add a backend, database, Redis, paid API, custom domain, or paid monitoring service for the read-only proof of concept.

## Current prototype dependencies
- Owlbear Rodeo SDK: `^3.0.0`
- TypeScript: `^7.0.2`
- Vite: `^8.4.2`
- Node.js: `^20.19.0 || >=22.12.0`

Versions are declared in the app package manifest. A lockfile should be committed after dependency installation is available and the build is verified.

## Free-first decision checklist
Before adding a service or dependency:
1. Is it required for the current milestone?
2. Is there a maintained open-source alternative?
3. Can local development avoid the service entirely?
4. Does the free tier require a credit card?
5. What are the quotas and inactivity limits?
6. Can we migrate away without losing user data?
7. Is the service collecting personal or campaign data?

## Explicit exclusions for the first prototype
No paid hosting, paid database, commercial rules API, analytics tracker, telemetry service, account-linking provider, or external backend.
