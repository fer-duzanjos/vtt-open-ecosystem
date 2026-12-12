import { createClient } from "@supabase/supabase-js";

const url = import.meta.env.VITE_SUPABASE_URL;
const key = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY;

export const isConfigured = Boolean(url && key);

// Only the publishable key ever reaches the browser. Authorization is enforced by RLS and
// the database commands, not by this client.
export const supabase = createClient(url || "http://localhost", key || "missing-key", {
  auth: {
    flowType: "pkce",
    persistSession: true,
    autoRefreshToken: true,
    detectSessionInUrl: true,
  },
});

export const passwordLoginEnabled = import.meta.env.VITE_ENABLE_PASSWORD_LOGIN === "true";
