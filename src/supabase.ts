import { createClient } from '@supabase/supabase-js';

// The same Supabase project the booths write to. Both values are public by design
// (the browser key only reaches what the database allows anonymous visitors), but
// they are set per deployment, not hard-coded: see .env.example.
const url = import.meta.env.VITE_SUPABASE_URL as string | undefined;
const key = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY as string | undefined;

export const isConfigured = Boolean(url && key);

export const supabase = createClient(url ?? 'http://localhost', key ?? 'not-configured', {
  // A visitor never signs in, so there is no session to keep or refresh.
  auth: { persistSession: false, autoRefreshToken: false },
});
