# Encruzilhada web app

The browser app for the group: React, Vite and TypeScript on top of Supabase. The interface is in Brazilian Portuguese.

## What it does today

- Sign in with Discord (plus an email/password form that only appears when `VITE_ENABLE_PASSWORD_LOGIN=true`, for local development and tests).
- List the user's campaigns, create one, accept a pending invitation.
- Campaign page: member roster, characters with their own D&D edition (2014 or 2024), and for the GM, invitation links that can be copied and cancelled.
- Invitation page (`/convite/<token>`): shows the campaign name and joins as a player.

Everything is authorized by the database (RLS and command functions in `supabase/migrations`). The browser holds only the publishable key.

## Running locally

```sh
# 1. Start the local Supabase stack (needs Docker)
cd supabase && npm ci && npx supabase start

# 2. Point the app at it
cd ../apps/vtt-web && npm ci
cp .env.example .env.local
#    VITE_SUPABASE_URL=http://127.0.0.1:54321
#    VITE_SUPABASE_PUBLISHABLE_KEY=<PUBLISHABLE_KEY from `npx supabase status`>
#    VITE_ENABLE_PASSWORD_LOGIN=true

# 3. Run it
npm run dev   # http://localhost:5173
```

## Tests

```sh
npm run typecheck
npm run e2e   # builds the app and runs Playwright on desktop and mobile against the local stack
```

`npm run e2e` reads the local API URL and key from `supabase status`, so the local Supabase stack must be running. CI does the same in `.github/workflows/web-app.yml`.

## Deploying to Vercel

Import the repository in Vercel with **Root Directory** `apps/vtt-web`. `vercel.json` sets the build, the single-page-app rewrite and basic security headers. Set these environment variables in the Vercel project:

| Name | Value |
|---|---|
| `VITE_SUPABASE_URL` | `https://nqpraidzmtgreeuhdohn.supabase.co` |
| `VITE_SUPABASE_PUBLISHABLE_KEY` | The project's `sb_publishable_…` key |

Leave `VITE_ENABLE_PASSWORD_LOGIN` unset in production. Then add the Vercel URL to Supabase → Authentication → URL Configuration (Site URL and `https://<app>.vercel.app/**` in Redirect URLs).
