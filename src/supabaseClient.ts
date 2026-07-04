import { createClient } from "@supabase/supabase-js";

let supabaseUrl = import.meta.env.VITE_SUPABASE_URL || "https://placeholder-project.supabase.co";
let supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY || "placeholder-anon-key-temporary-disabled-warnings";

// Defensive check: strip leading/trailing quotes and whitespace
supabaseUrl = supabaseUrl.replace(/^['"]|['"]$/g, "").trim();
supabaseAnonKey = supabaseAnonKey.replace(/^['"]|['"]$/g, "").trim();

console.log('URL_RAW:', JSON.stringify(supabaseUrl));
console.log('URL_LENGTH:', supabaseUrl.length);
console.log('KEY_START:', JSON.stringify(supabaseAnonKey.slice(0, 20)));
console.log('KEY_END:', JSON.stringify(supabaseAnonKey.slice(-20)));
console.log('KEY_LENGTH:', supabaseAnonKey.length);

export const isSupabaseConfigured = !!(import.meta.env.VITE_SUPABASE_URL && import.meta.env.VITE_SUPABASE_ANON_KEY);

export const supabase = createClient(supabaseUrl, supabaseAnonKey);
