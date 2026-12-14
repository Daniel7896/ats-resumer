import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.39.8";
import { corsHeadersFor } from "../_shared/cors.ts";


// Constant-time comparison so the expected signature can't be guessed byte by byte.
function timingSafeEqual(a: string, b: string): boolean {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) {
    diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  }
  return diff === 0;
}

serve(async (req) => {
  const corsHeaders = corsHeadersFor(req);

  if (req.method === "OPTIONS") {
    return new Response("ok", { headers: corsHeaders });
  }

  if (req.method !== "POST") {
    return new Response(JSON.stringify({ error: "Method not allowed" }), {
      status: 405,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }

  try {
    const authHeader = req.headers.get("Authorization");
    if (!authHeader) {
      return new Response(JSON.stringify({ error: "Missing Authorization header" }), {
        status: 401,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    // Initialize Supabase Client with User Auth Context
    const supabaseClient = createClient(
      Deno.env.get("SUPABASE_URL") ?? "",
      Deno.env.get("SUPABASE_ANON_KEY") ?? "",
      { global: { headers: { Authorization: authHeader } } }
    );

    // Initialize Admin Supabase Client
    const supabaseAdmin = createClient(
      Deno.env.get("SUPABASE_URL") ?? "",
      Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") ?? ""
    );

    // Get User Auth Details
    const {
      data: { user },
      error: userError,
    } = await supabaseClient.auth.getUser();

    if (userError || !user) {
      return new Response(JSON.stringify({ error: "Unauthorized user token" }), {
        status: 401,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const body = await req.json().catch(() => null);
    const razorpay_order_id = typeof body?.razorpay_order_id === "string" ? body.razorpay_order_id : "";
    const razorpay_payment_id = typeof body?.razorpay_payment_id === "string" ? body.razorpay_payment_id : "";
    const razorpay_signature = typeof body?.razorpay_signature === "string" ? body.razorpay_signature : "";

    if (!razorpay_order_id || !razorpay_payment_id) {
      return new Response(JSON.stringify({ error: "Missing order_id or payment_id" }), {
        status: 400,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    // Explicitly reject any mock order or payment IDs in the production deployed function
    if (
      razorpay_order_id.includes("mock") || 
      razorpay_payment_id.includes("mock") || 
      (razorpay_signature && razorpay_signature.includes("mock"))
    ) {
      return new Response(JSON.stringify({ error: "Mock payments are prohibited." }), {
        status: 400,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    // Razorpay ids are short alphanumeric strings; reject anything else early.
    if (
      !/^order_[A-Za-z0-9]{6,40}$/.test(razorpay_order_id) ||
      !/^pay_[A-Za-z0-9]{6,40}$/.test(razorpay_payment_id) ||
      (razorpay_signature && !/^[a-f0-9]{64}$/.test(razorpay_signature))
    ) {
      return new Response(JSON.stringify({ error: "Invalid payment details" }), {
        status: 400,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    // Retrieve order log from DB
    const { data: paymentLog, error: logError } = await supabaseAdmin
      .from("payments")
      .select("*")
      .eq("razorpay_order_id", razorpay_order_id)
      .single();

    if (logError || !paymentLog) {
      return new Response(JSON.stringify({ error: "Payment record not found" }), {
        status: 400,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    // CRITICAL: Explicit ownership check to prevent cross-user verification tampering (defense in depth)
    if (paymentLog.user_id !== user.id) {
      return new Response(JSON.stringify({ error: "Order does not belong to this user" }), {
        status: 403,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    // Idempotency: an order that was already verified must not add credits
    // again if the same order/payment/signature is replayed.
    if (paymentLog.status === "paid") {
      const { data: prof } = await supabaseAdmin
        .from("profiles")
        .select("credits")
        .eq("id", user.id)
        .single();
      return new Response(
        JSON.stringify({ success: true, credits: prof?.credits ?? null, credits_added: 0, already_verified: true }),
        { headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    // Real Signature Verification
    const keySecret = Deno.env.get("RAZORPAY_KEY_SECRET");
    if (!keySecret) {
      return new Response(JSON.stringify({ error: "Server error: verification secret is missing" }), {
        status: 500,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    if (!razorpay_signature) {
      return new Response(JSON.stringify({ error: "Missing signature for verification" }), {
        status: 400,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    // Compute signature: HMAC-SHA256 of order_id + "|" + payment_id
    const key = await crypto.subtle.importKey(
      "raw",
      new TextEncoder().encode(keySecret),
      { name: "HMAC", hash: "SHA-256" },
      false,
      ["sign"]
    );
    const data = new TextEncoder().encode(`${razorpay_order_id}|${razorpay_payment_id}`);
    const signatureBuffer = await crypto.subtle.sign("HMAC", key, data);
    const expectedSignature = Array.from(new Uint8Array(signatureBuffer))
      .map((b) => b.toString(16).padStart(2, "0"))
      .join("");

    if (!timingSafeEqual(expectedSignature, String(razorpay_signature))) {
      // Mark transaction as failed
      await supabaseAdmin
        .from("payments")
        .update({ status: "failed" })
        .eq("razorpay_order_id", razorpay_order_id);

      return new Response(JSON.stringify({ error: "Invalid payment signature" }), {
        status: 400,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    // Signature is valid. Mark the order paid and add its credits in one
    // database transaction. The function locks the order row, so two verify
    // calls racing each other can only credit the account once.
    // CRITICAL SECURITY NOTE: credits are only ever added server-side with
    // service_role, here and in the signup trigger. Never move this client-side.
    const { data: result, error: creditError } = await supabaseAdmin.rpc("complete_credit_purchase", {
      p_order_id: razorpay_order_id,
      p_payment_id: razorpay_payment_id,
      p_signature: razorpay_signature,
    });

    if (creditError) {
      throw creditError;
    }

    const row = Array.isArray(result) ? result[0] : result;

    return new Response(
      JSON.stringify({
        success: true,
        credits: row?.balance ?? null,
        credits_added: row?.credits_added ?? 0,
        already_verified: row?.already_completed ?? false,
      }),
      { headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );

  } catch (err: any) {
    console.error("verify-payment error:", err);
    return new Response(JSON.stringify({ error: "Something went wrong on our side. Please try again." }), {
      status: 500,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }
});
