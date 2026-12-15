import React, { useEffect, useState } from "react";
import { useAuth } from "../context/AuthContext";
import { supabase, supabaseUrl, supabaseAnonKey, razorpayKeyId } from "../supabaseClient";
import { Check, ArrowRight, Loader2 } from "lucide-react";

interface CreditPack {
  id: string;
  name: string;
  credits: number;
  price: number;
  description: string | null;
  highlight: boolean;
}

interface PricingProps {
  setCurrentPage: (page: any) => void;
}

const loadScript = (src: string): Promise<boolean> => {
  return new Promise((resolve) => {
    const script = document.createElement("script");
    script.src = src;
    script.onload = () => resolve(true);
    script.onerror = () => resolve(false);
    document.body.appendChild(script);
  });
};

export const Pricing: React.FC<PricingProps> = ({ setCurrentPage }) => {
  const { user, profile, credits, refreshProfile } = useAuth();

  // Packs and the signup bonus come from the database (credit_packs and
  // credit_settings), so prices are changed in one place.
  const [packs, setPacks] = useState<CreditPack[] | null>(null);
  const [signupCredits, setSignupCredits] = useState<number | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [buyingPack, setBuyingPack] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  useEffect(() => {
    const loadPricing = async () => {
      const [packsRes, settingsRes] = await Promise.all([
        supabase
          .from("credit_packs")
          .select("id, name, credits, price, description, highlight")
          .eq("active", true)
          .order("sort_order", { ascending: true }),
        supabase.from("credit_settings").select("value").eq("key", "signup_credits").maybeSingle(),
      ]);

      if (packsRes.error) {
        console.error("Failed to load credit packs:", packsRes.error);
        setLoadError("Could not load prices. Please refresh the page.");
      } else {
        setPacks((packsRes.data ?? []).map((p) => ({ ...p, price: Number(p.price) })) as CreditPack[]);
      }
      if (!settingsRes.error && settingsRes.data) {
        setSignupCredits(settingsRes.data.value);
      }
    };

    loadPricing();

    // Cleanup: restore scroll properties if component unmounts
    return () => {
      document.body.style.overflow = "";
      document.documentElement.style.overflow = "";
    };
  }, []);

  const showPurchased = (pack: CreditPack, balance: number | null | undefined, mock = false) => {
    const tail = typeof balance === "number" ? ` Your balance is now ${balance} credits.` : "";
    setSuccessMsg(`${mock ? "[MOCK] " : ""}Added ${pack.credits} credits.${tail}`);
    setTimeout(() => setSuccessMsg(null), 7000);
  };

  const handleBuyPack = async (pack: CreditPack) => {
    if (!user) {
      setCurrentPage("auth");
      return;
    }

    setBuyingPack(pack.id);
    setErrorMsg(null);
    setSuccessMsg(null);

    try {
      const session = (await supabase.auth.getSession()).data.session;
      if (!session) {
        throw new Error("No active authentication session. Please sign in again.");
      }

      // Check if we should use mock payment flow (DEV environment only and no Key ID configured)
      const useMockFlow = import.meta.env.DEV && !razorpayKeyId;

      // 1. Create the order via create-razorpay-order Edge Function
      const createOrderUrl = `${supabaseUrl}/functions/v1/create-razorpay-order`;
      const orderRes = await fetch(createOrderUrl, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "Authorization": `Bearer ${session.access_token}`,
          "apikey": supabaseAnonKey
        },
        body: JSON.stringify({ pack_id: pack.id, mock: useMockFlow })
      });

      if (!orderRes.ok) {
        const errData = await orderRes.json();
        throw new Error(errData.error || "Failed to initiate transaction");
      }

      const orderData = await orderRes.json();

      if (useMockFlow) {
        // Mock Sandbox Checkout Flow (DEV environment only)
        const confirmMock = window.confirm(
          `[SANDBOX MODE] Simulate successful payment of ₹${orderData.amount / 100} for ${pack.credits} credits?`
        );

        if (!confirmMock) {
          throw new Error("Mock payment cancelled by user");
        }

        // Call verify-payment Edge Function with mock details
        const verifyUrl = `${supabaseUrl}/functions/v1/verify-payment`;
        const verifyRes = await fetch(verifyUrl, {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            "Authorization": `Bearer ${session.access_token}`,
            "apikey": supabaseAnonKey
          },
          body: JSON.stringify({
            razorpay_order_id: orderData.id,
            razorpay_payment_id: `pay_mock_${Math.random().toString(36).substring(2, 15)}`,
            razorpay_signature: "mock_signature_approved"
          })
        });

        if (!verifyRes.ok) {
          const errData = await verifyRes.json();
          throw new Error(errData.error || "Mock payment verification failed");
        }

        const verifyData = await verifyRes.json();
        if (!verifyData.success) {
          throw new Error("Mock payment verification returned failure");
        }

        await refreshProfile();
        showPurchased(pack, verifyData.credits, true);
        return;
      }

      // Real Checkout Flow
      const isLoaded = await loadScript("https://checkout.razorpay.com/v1/checkout.js");
      if (!isLoaded) {
        throw new Error("Failed to load Razorpay Checkout SDK. Check your internet connection.");
      }

      const options = {
        key: razorpayKeyId,
        amount: orderData.amount,
        currency: orderData.currency,
        name: "ATS Resumer",
        description: `${pack.name} pack: ${pack.credits} credits`,
        order_id: orderData.id,
        handler: async function (response: any) {
          try {
            setBuyingPack(pack.id);
            const verifyUrl = `${supabaseUrl}/functions/v1/verify-payment`;
            const verifyRes = await fetch(verifyUrl, {
              method: "POST",
              headers: {
                "Content-Type": "application/json",
                "Authorization": `Bearer ${session.access_token}`,
                "apikey": supabaseAnonKey
              },
              body: JSON.stringify({
                razorpay_order_id: response.razorpay_order_id,
                razorpay_payment_id: response.razorpay_payment_id,
                razorpay_signature: response.razorpay_signature
              })
            });

            if (!verifyRes.ok) {
              const errData = await verifyRes.json();
              throw new Error(errData.error || "Payment verification failed");
            }

            const verifyData = await verifyRes.json();
            if (!verifyData.success) {
              throw new Error("Payment verification failed");
            }

            await refreshProfile();
            showPurchased(pack, verifyData.credits);
          } catch (err: any) {
            console.error("Signature verification error:", err);
            alert(`Payment verification failed: ${err.message}`);
          } finally {
            setBuyingPack(null);
          }
        },
        prefill: {
          name: profile?.full_name || "",
          email: user.email || ""
        },
        theme: {
          color: "#17201B"
        },
        modal: {
          ondismiss: function () {
            setBuyingPack(null);
            document.body.style.overflow = "";
            document.documentElement.style.overflow = "";
          }
        }
      };

      const rzp = new (window as any).Razorpay(options);
      rzp.on("payment.failed", function (response: any) {
        console.error("Payment failed:", response.error);
        alert(`Payment failed: ${response.error.description}`);
      });
      rzp.open();

    } catch (err: any) {
      console.error("Credit purchase failed:", err);
      setErrorMsg(err.message || "An unexpected error occurred during checkout.");
    } finally {
      setBuyingPack(null);
    }
  };

  const lowestPerCredit = packs && packs.length > 0 ? Math.min(...packs.map((p) => p.price / p.credits)) : null;

  return (
    <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6 lg:px-8 lg:py-16">
      <div className="rise mx-auto max-w-2xl text-center">
        <p className="eyebrow">Pricing</p>
        <h1 className="mt-4 text-5xl sm:text-6xl leading-[1]">
          Pay per scan. <em className="marker is-on">Never</em> per month.
        </h1>
        <p className="mt-5 text-lg text-slate-600">
          Buy a pack once and use it whenever you apply. One scan uses one credit, and credits never expire.
        </p>

        {user && credits !== null && (
          <p className="mt-6 inline-flex items-center gap-2 rounded-full border border-ink/15 bg-sheet px-4 py-1.5 text-sm text-ink">
            <span className="h-1.5 w-1.5 rounded-full bg-teal-500" />
            You have <strong className="font-semibold tabular-nums">{credits}</strong> credit{credits === 1 ? "" : "s"}
          </p>
        )}

        {successMsg && (
          <div role="status" className="pop mt-6 rounded-2xl border border-teal-200 bg-teal-50 px-6 py-3 text-sm font-medium text-teal-800">
            {successMsg}
          </div>
        )}
        {(errorMsg || loadError) && (
          <div role="alert" className="pop mt-6 rounded-2xl border border-pen/25 bg-rose-50 px-6 py-3 text-sm font-medium text-rose-800">
            {errorMsg || loadError}
          </div>
        )}
      </div>

      <div className="mx-auto mt-14 grid max-w-5xl grid-cols-1 items-stretch gap-6 md:grid-cols-3">
        {/* Free */}
        <div className="rise card flex flex-col p-7" style={{ "--d": "80ms" } as React.CSSProperties}>
          <h2 className="text-3xl">Free</h2>
          <p className="mt-1 text-sm text-slate-500">Try it before you buy anything.</p>
          <div className="mt-6 flex items-baseline gap-1.5">
            <span className="font-display text-6xl leading-none text-ink">₹0</span>
          </div>
          <ul className="mt-7 space-y-3 border-t border-ink/10 pt-6">
            <PackFeature>{signupCredits !== null ? `${signupCredits} free scans when you sign up` : "Free scans when you sign up"}</PackFeature>
            <PackFeature>Full keyword report</PackFeature>
            <PackFeature>Rewritten resume you can edit and download as Word or PDF</PackFeature>
          </ul>
          <button onClick={() => setCurrentPage(user ? "dashboard" : "auth")} className="btn btn-line mt-auto w-full !mt-8">
            {user ? "Use my credits" : "Sign up free"}
            <ArrowRight className="btn-arrow h-4 w-4" />
          </button>
        </div>

        {packs === null && !loadError &&
          [0, 1].map((i) => (
            <div key={i} className="card flex flex-col gap-4 p-7" aria-busy="true">
              <div className="skeleton h-8 w-28" />
              <div className="skeleton h-4 w-40" />
              <div className="skeleton mt-4 h-14 w-32" />
              <div className="skeleton mt-6 h-3 w-full" />
              <div className="skeleton h-3 w-5/6" />
              <div className="skeleton h-3 w-4/6" />
              <div className="skeleton mt-auto h-12 w-full rounded-full" />
            </div>
          ))}

        {(packs ?? []).map((pack, index) => {
          const perCredit = pack.price / pack.credits;
          const isBestValue = lowestPerCredit !== null && (packs?.length ?? 0) > 1 && perCredit === lowestPerCredit;
          const dark = pack.highlight;
          return (
            <div
              key={pack.id}
              className={`rise relative flex flex-col p-7 transition-transform duration-300 hover:-translate-y-1 ${
                dark ? "rounded-2xl bg-ink text-paper shadow-[0_30px_60px_-30px_rgba(23,32,27,.8)]" : "card"
              }`}
              style={{ "--d": `${160 + index * 80}ms` } as React.CSSProperties}
            >
              {dark && (
                <span className="absolute -top-3 right-6 rounded-full bg-marker px-3 py-1 font-mono text-[10px] uppercase tracking-widest text-ink">
                  {isBestValue ? "Best value" : "Most popular"}
                </span>
              )}
              <h2 className={`text-3xl ${dark ? "!text-paper" : ""}`}>{pack.name}</h2>
              <p className={`mt-1 text-sm ${dark ? "text-paper/60" : "text-slate-500"}`}>{pack.description || `${pack.credits} scans, use them anytime.`}</p>

              <div className="mt-6 flex items-baseline gap-2">
                <span className="font-display text-6xl leading-none">₹{pack.price}</span>
                <span className={`text-sm ${dark ? "text-paper/50" : "text-slate-400"}`}>one time</span>
              </div>
              <p className={`mt-2 font-mono text-xs ${dark ? "text-marker" : "text-slate-500"}`}>
                {pack.credits} credits · ₹{perCredit.toFixed(perCredit < 10 ? 2 : 0)} per scan
              </p>

              <ul className={`mt-7 space-y-3 border-t pt-6 ${dark ? "border-paper/15" : "border-ink/10"}`}>
                <PackFeature dark={dark}>{pack.credits} resume scans</PackFeature>
                <PackFeature dark={dark}>Credits never expire</PackFeature>
                <PackFeature dark={dark}>Failed scans are refunded</PackFeature>
                <PackFeature dark={dark}>Every report saved to History</PackFeature>
              </ul>

              <button
                onClick={() => handleBuyPack(pack)}
                disabled={buyingPack !== null}
                className={`btn w-full !mt-8 mt-auto ${dark ? "btn-marker" : "btn-ink"}`}
              >
                {buyingPack === pack.id ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" />
                    Opening checkout
                  </>
                ) : (
                  <>
                    {user ? `Buy ${pack.credits} credits` : "Get started"}
                    <ArrowRight className="btn-arrow h-4 w-4" />
                  </>
                )}
              </button>
            </div>
          );
        })}
      </div>

      <p className="mt-12 text-center text-sm text-slate-500">
        Payments are handled by Razorpay (UPI, cards, netbanking). Credits are added as soon as the payment is confirmed.
      </p>
    </div>
  );
};

const PackFeature: React.FC<{ children: React.ReactNode; dark?: boolean }> = ({ children, dark }) => (
  <li className="flex items-start gap-3 text-[14.5px]">
    <Check className={`mt-0.5 h-4 w-4 flex-shrink-0 ${dark ? "text-marker" : "text-teal-600"}`} strokeWidth={2.5} />
    <span className={dark ? "text-paper/85" : "text-slate-700"}>{children}</span>
  </li>
);
