import { createClient } from "@supabase/supabase-js";

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL as string | undefined;
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined;

/** False when Supabase env vars are missing: the app still works, with profiles kept in this browser only. */
export const isSupabaseConfigured = Boolean(supabaseUrl && supabaseAnonKey);

if (!isSupabaseConfigured) {
  console.warn("[Finshala] Supabase is not configured. Accounts and cloud sync are disabled; data stays in this browser.");
}

// NOTE: only ever put the public *anon* key here. Anything prefixed VITE_ is shipped to every visitor.
export const supabase = createClient(
  supabaseUrl || "http://localhost:54321",
  supabaseAnonKey || "public-anon-key-not-configured",
  { auth: { persistSession: isSupabaseConfigured, autoRefreshToken: isSupabaseConfigured } },
);
