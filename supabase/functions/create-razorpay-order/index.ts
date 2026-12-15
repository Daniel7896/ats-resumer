import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.39.8";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};

serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response("ok", { headers: corsHeaders });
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
      // New publishable key first; legacy anon key as a fallback until legacy keys are turned off.
      JSON.parse(Deno.env.get("SUPABASE_PUBLISHABLE_KEYS") || "{}").default ?? Deno.env.get("SUPABASE_ANON_KEY") ?? "",
      { global: { headers: { Authorization: authHeader } } }
    );

    // Initialize Admin Supabase Client for database lookups and writes
    const supabaseAdmin = createClient(
      Deno.env.get("SUPABASE_URL") ?? "",
      // New secret key first; legacy service_role key as a fallback until legacy keys are turned off.
      JSON.parse(Deno.env.get("SUPABASE_SECRET_KEYS") || "{}").default ?? Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") ?? ""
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

    const { pack_id, mock = false } = await req.json();

    if (!pack_id || typeof pack_id !== "string") {
      return new Response(JSON.stringify({ error: "Missing pack_id parameter" }), {
        status: 400,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    // Look up the pack from the DB (never trust price or credits from the frontend)
    const { data: pack, error: packError } = await supabaseAdmin
      .from("credit_packs")
      .select("id, name, credits, price")
      .eq("id", pack_id)
      .eq("active", true)
      .single();

    if (packError || !pack) {
      return new Response(JSON.stringify({ error: "This credit pack is not available." }), {
        status: 400,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const price = Number(pack.price);
    const amountPaise = Math.round(price * 100);
    const paymentRow = {
      user_id: user.id,
      pack_id: pack.id,
      credits: pack.credits,
      amount: price,
      status: "created",
    };

    const isDev = Deno.env.get("ENVIRONMENT") === "development";
    const keyId = Deno.env.get("RAZORPAY_KEY_ID");
    const keySecret = Deno.env.get("RAZORPAY_KEY_SECRET");

    // Gate Mock Mode strictly behind development environment flag
    if (mock || !keyId || !keySecret) {
      if (!isDev) {
        return new Response(
          JSON.stringify({ error: "Mock mode is only permitted in the local development environment." }),
          {
            status: 403,
            headers: { ...corsHeaders, "Content-Type": "application/json" },
          }
        );
      }

      // Generate a mock order ID
      const mockOrderId = `order_mock_${Math.random().toString(36).substring(2, 15)}`;
      
      // Log the mock order creation in the payments table
      const { error: dbError } = await supabaseAdmin.from("payments").insert({
        ...paymentRow,
        razorpay_order_id: mockOrderId,
      });

      if (dbError) {
        throw dbError;
      }

      return new Response(JSON.stringify({
        id: mockOrderId,
        amount: amountPaise,
        currency: "INR",
        credits: pack.credits,
        pack_name: pack.name,
        mock: true
      }), {
        headers: { ...corsHeaders, "Content-Type": "application/json" }
      });
    }

    // Call Real Razorpay API
    const auth = btoa(`${keyId}:${keySecret}`);
    const response = await fetch("https://api.razorpay.com/v1/orders", {
      method: "POST",
      headers: {
        "Authorization": `Basic ${auth}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        amount: amountPaise,
        currency: "INR",
        receipt: `rcpt_${user.id.substring(0, 8)}_${Date.now()}`,
        notes: { user_id: user.id, pack_id: pack.id, credits: String(pack.credits) },
      })
    });

    if (!response.ok) {
      console.error("Razorpay order error:", await response.text());
      return new Response(JSON.stringify({ error: "Could not start the payment. Please try again." }), {
        status: 502,
        headers: { ...corsHeaders, "Content-Type": "application/json" }
      });
    }

    const order = await response.json();

    // Log real order creation in the payments table
    const { error: dbError } = await supabaseAdmin.from("payments").insert({
      ...paymentRow,
      razorpay_order_id: order.id,
    });

    if (dbError) {
      throw dbError;
    }

    return new Response(JSON.stringify({
      id: order.id,
      amount: order.amount,
      currency: order.currency,
      credits: pack.credits,
      pack_name: pack.name,
      mock: false
    }), {
      headers: { ...corsHeaders, "Content-Type": "application/json" }
    });

  } catch (err: any) {
    console.error("create-razorpay-order error:", err);
    return new Response(JSON.stringify({ error: err.message || "Internal server error" }), {
      status: 500,
      headers: { ...corsHeaders, "Content-Type": "application/json" }
    });
  }
});
