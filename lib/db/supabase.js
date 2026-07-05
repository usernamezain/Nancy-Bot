// ─────────────────────────────────────────────────────────────────────────────
//  NANCY BOT — Supabase Master Database Client
//  Shared singleton client — import this from any file that needs Supabase.
// ─────────────────────────────────────────────────────────────────────────────

const { createClient } = require("@supabase/supabase-js");

const SUPABASE_URL = process.env.SUPABASE_URL;
const SUPABASE_KEY = process.env.SUPABASE_KEY;

let supabase;

if (!SUPABASE_URL || !SUPABASE_KEY) {
  console.error("❌ ERROR: SUPABASE_URL or SUPABASE_KEY environment variables are missing!");
  console.error("Please add them in your Hugging Face Space Settings under 'Variables and Secrets'.");
  // Provide a dummy client that throws clean errors on invocation rather than crashing process on load
  supabase = {
    from: () => ({
      select: () => ({ eq: () => ({ maybeSingle: () => Promise.resolve({ error: new Error("Supabase is not configured.") }) }) }),
      upsert: () => Promise.resolve({ error: new Error("Supabase is not configured.") }),
      insert: () => ({ select: () => ({ single: () => Promise.resolve({ error: new Error("Supabase is not configured.") }) }) }),
      delete: () => Promise.resolve({ error: new Error("Supabase is not configured.") }),
    })
  };
} else {
  supabase = createClient(SUPABASE_URL, SUPABASE_KEY, {
    auth: { persistSession: false },
  });
}

module.exports = supabase;
