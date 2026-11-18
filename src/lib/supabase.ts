import { createClient } from "@supabase/supabase-js";

const url = process.env.EXPO_PUBLIC_SUPABASE_URL;
const key = process.env.EXPO_PUBLIC_SUPABASE_KEY;

if (!url || !key) {
  throw new Error(
    "Missing EXPO_PUBLIC_SUPABASE_URL / EXPO_PUBLIC_SUPABASE_KEY. Copy .env.example to .env and restart Expo."
  );
}

// No auth yet, so there's no session to persist.
export const supabase = createClient(url, key, {
  auth: { persistSession: false, autoRefreshToken: false },
});
