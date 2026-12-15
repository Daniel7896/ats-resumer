// CORS for the edge functions.
//
// Only the site itself (and local dev) may call these functions from a browser.
// Set ALLOWED_ORIGINS as a comma-separated list to override, e.g.
//   supabase secrets set ALLOWED_ORIGINS=https://ats-resumer-green.vercel.app,https://yourdomain.com
// Requests without an Origin header (curl, server-to-server) are unaffected:
// CORS is a browser rule, and every function still checks the user's token.

const DEFAULT_ORIGINS = [
  "https://ats-resumer-green.vercel.app",
  "http://localhost:5173",
  "http://127.0.0.1:5173",
];

const allowedOrigins = (Deno.env.get("ALLOWED_ORIGINS") ?? "")
  .split(",")
  .map((o) => o.trim().replace(/\/$/, ""))
  .filter(Boolean);

const origins = allowedOrigins.length > 0 ? allowedOrigins : DEFAULT_ORIGINS;

export function corsHeadersFor(req: Request): Record<string, string> {
  const origin = req.headers.get("Origin") ?? "";
  const allowOrigin = origins.includes(origin) ? origin : origins[0];
  return {
    "Access-Control-Allow-Origin": allowOrigin,
    "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
    "Access-Control-Allow-Methods": "POST, OPTIONS",
    "Vary": "Origin",
  };
}
