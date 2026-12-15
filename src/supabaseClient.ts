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

const rawSupabaseUrl = import.meta.env.VITE_SUPABASE_URL || "";
const rawSupabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY || "";

export const supabaseUrl = cleanEnvValue(rawSupabaseUrl, "VITE_SUPABASE_URL") || "https://placeholder-project.supabase.co";
export const supabaseAnonKey = cleanEnvValue(rawSupabaseAnonKey, "VITE_SUPABASE_ANON_KEY") || "placeholder-anon-key-temporary-disabled-warnings";

// Also sanitize Razorpay Key ID if present
const rawRazorpayKey = import.meta.env.VITE_RAZORPAY_KEY_ID || "";
export const razorpayKeyId = cleanEnvValue(rawRazorpayKey, "VITE_RAZORPAY_KEY_ID");


// Determine if configured: check if the cleaned values are not empty/placeholder
export const isSupabaseConfigured = !!(
  rawSupabaseUrl && 
  rawSupabaseAnonKey && 
  supabaseUrl !== "https://placeholder-project.supabase.co" && 
  supabaseAnonKey !== "placeholder-anon-key-temporary-disabled-warnings"
);

// Guard against shipping a privileged key to the browser by mistake.
// A service_role key bypasses all row-level security and must never be public.
function jwtRole(key: string): string | null {
  try {
    const payload = key.split(".")[1];
    if (!payload) return null;
    return JSON.parse(atob(payload.replace(/-/g, "+").replace(/_/g, "/"))).role ?? null;
  } catch {
    return null;
  }
}

// Also catch the new-style secret keys (sb_secret_...), which must never reach the browser either.
export const isServiceRoleKey = jwtRole(supabaseAnonKey) === "service_role" || supabaseAnonKey.startsWith("sb_secret_");
if (isServiceRoleKey) {
  console.error(
    "VITE_SUPABASE_ANON_KEY is a service_role key. Replace it with the anon public key and rotate the service_role key."
  );
}

export const supabase = createClient(supabaseUrl, isServiceRoleKey ? "service-role-key-blocked" : supabaseAnonKey);

