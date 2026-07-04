import { createClient } from "@supabase/supabase-js";

let supabaseUrl = import.meta.env.VITE_SUPABASE_URL || "https://placeholder-project.supabase.co";
let supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY || "placeholder-anon-key-temporary-disabled-warnings";

// Defensive check: strip leading/trailing quotes and whitespace
supabaseUrl = supabaseUrl.replace(/^['"]|['"]$/g, "").trim();
supabaseAnonKey = supabaseAnonKey.replace(/^['"]|['"]$/g, "").trim();

export const isSupabaseConfigured = !!(import.meta.env.VITE_SUPABASE_URL && import.meta.env.VITE_SUPABASE_ANON_KEY);

export const supabase = createClient(supabaseUrl, supabaseAnonKey);
