// ─────────────────────────────────────────────────────────────────────────────
//  NANCY BOT — Supabase Master Database Client
//  Shared singleton client — import this from any file that needs Supabase.
// ─────────────────────────────────────────────────────────────────────────────

const { createClient } = require("@supabase/supabase-js");

const SUPABASE_URL = process.env.SUPABASE_URL;
const SUPABASE_KEY = process.env.SUPABASE_KEY;

if (!SUPABASE_URL || !SUPABASE_KEY) {
  console.warn("[SUPABASE] WARNING: SUPABASE_URL or SUPABASE_KEY env vars are missing!");
}

const supabase = createClient(SUPABASE_URL, SUPABASE_KEY, {
  auth: { persistSession: false },
});

module.exports = supabase;
