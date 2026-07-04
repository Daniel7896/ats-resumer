import { createClient } from "@supabase/supabase-js";

function cleanEnvValue(val: string, keyName: string): string {
  if (!val) return "";
  
  // If the user pasted the entire .env file contents by mistake, extract the line with the key
  if (val.includes("\n") || val.includes("\r")) {
    const lines = val.split(/\r?\n/);
    const line = lines.find(l => l.trim().startsWith(keyName + "="));
    if (line) {
      val = line.split("=").slice(1).join("=");
    } else {
      // Fallback: use first non-empty line
      const firstNonEmpty = lines.find(l => l.trim().length > 0);
      val = firstNonEmpty || val;
    }
  }

  // Strip prefix key name if present (e.g. KEY_NAME=value)
  const trimmed = val.trim();
  if (trimmed.startsWith(keyName + "=")) {
    val = trimmed.substring(keyName.length + 1);
  }

  // Remove any quotes, backslashes, and all whitespace/newlines
  return val.replace(/['"`\s\\]/g, "").trim();
}

let rawSupabaseUrl = import.meta.env.VITE_SUPABASE_URL || "";
let rawSupabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY || "";

export const supabaseUrl = cleanEnvValue(rawSupabaseUrl, "VITE_SUPABASE_URL") || "https://placeholder-project.supabase.co";
export const supabaseAnonKey = cleanEnvValue(rawSupabaseAnonKey, "VITE_SUPABASE_ANON_KEY") || "placeholder-anon-key-temporary-disabled-warnings";

// Also sanitize Razorpay Key ID if present
let rawRazorpayKey = import.meta.env.VITE_RAZORPAY_KEY_ID || "";
export const razorpayKeyId = cleanEnvValue(rawRazorpayKey, "VITE_RAZORPAY_KEY_ID");

console.log('URL_RAW:', JSON.stringify(supabaseUrl));
console.log('URL_LENGTH:', supabaseUrl.length);
console.log('KEY_START:', JSON.stringify(supabaseAnonKey.slice(0, 20)));
console.log('KEY_END:', JSON.stringify(supabaseAnonKey.slice(-20)));
console.log('KEY_LENGTH:', supabaseAnonKey.length);

// Determine if configured: check if the cleaned values are not empty/placeholder
export const isSupabaseConfigured = !!(
  rawSupabaseUrl && 
  rawSupabaseAnonKey && 
  supabaseUrl !== "https://placeholder-project.supabase.co" && 
  supabaseAnonKey !== "placeholder-anon-key-temporary-disabled-warnings"
);

export const supabase = createClient(supabaseUrl, supabaseAnonKey);

