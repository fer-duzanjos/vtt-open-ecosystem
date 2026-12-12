// Runs the Playwright suite against the local Supabase stack started with `supabase start`.
// Reads the local API URL and publishable key from `supabase status`, so no key is committed.
import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import path from "node:path";

const here = path.dirname(fileURLToPath(import.meta.url));
const repoRoot = path.resolve(here, "../../..");

const status = spawnSync("npx", ["supabase", "status", "-o", "json"], {
  cwd: path.join(repoRoot, "supabase"),
  encoding: "utf8",
});
const jsonStart = status.stdout.indexOf("{");
if (status.status !== 0 || jsonStart < 0) {
  console.error("Could not read the local Supabase status. Run `npm ci` and `npx supabase start` in supabase/ first.");
  console.error(status.stderr);
  process.exit(1);
}
const local = JSON.parse(status.stdout.slice(jsonStart));

const result = spawnSync("npx", ["playwright", "test", ...process.argv.slice(2)], {
  stdio: "inherit",
  env: {
    ...process.env,
    VITE_SUPABASE_URL: local.API_URL,
    VITE_SUPABASE_PUBLISHABLE_KEY: local.PUBLISHABLE_KEY ?? local.ANON_KEY,
    VITE_ENABLE_PASSWORD_LOGIN: "true",
  },
});
process.exit(result.status ?? 1);
