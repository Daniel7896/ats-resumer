import React, { useEffect, useState } from "react";
import { useAuth } from "../context/AuthContext";
import { supabase, supabaseUrl, supabaseAnonKey, razorpayKeyId } from "../supabaseClient";
import { Check, ArrowRight, Loader2, Award, Zap, Gift, Coins, Crown, Briefcase, GraduationCap, Trophy, ClipboardCheck } from "lucide-react";

// Shown if the price row is missing from credit_settings.
const DEFAULT_PREMIUM_PRICE = 199;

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
  const [premiumPrice, setPremiumPrice] = useState<number>(DEFAULT_PREMIUM_PRICE);
  const [onWaitlist, setOnWaitlist] = useState(false);
  const [joiningWaitlist, setJoiningWaitlist] = useState(false);

  useEffect(() => {
    const loadPricing = async () => {
      const [packsRes, settingsRes, premiumRes] = await Promise.all([
        supabase
          .from("credit_packs")
          .select("id, name, credits, price, description, highlight")
          .eq("active", true)
          .order("sort_order", { ascending: true }),
        supabase.from("credit_settings").select("value").eq("key", "signup_credits").maybeSingle(),
        supabase.from("credit_settings").select("value").eq("key", "premium_monthly_price").maybeSingle(),
      ]);
      if (!premiumRes.error && premiumRes.data) {
        setPremiumPrice(premiumRes.data.value);
      }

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

    // Coming from an "Unlock with Premium" button: jump to the Premium card.
    if (sessionStorage.getItem("scrollToPremium")) {
      sessionStorage.removeItem("scrollToPremium");
      setTimeout(() => document.getElementById("premium")?.scrollIntoView({ behavior: "smooth", block: "center" }), 150);
    }

    // Cleanup: restore scroll properties if component unmounts
    return () => {
      document.body.style.overflow = "";
      document.documentElement.style.overflow = "";
    };
  }, []);

  // Is this user already on the Premium waitlist?
  useEffect(() => {
    if (!user) return;
    supabase
      .from("premium_waitlist")
      .select("user_id")
      .eq("user_id", user.id)
      .maybeSingle()
      .then(({ data }) => setOnWaitlist(!!data));
  }, [user]);

  const handleJoinWaitlist = async () => {
    if (!user) {
      setCurrentPage("auth");
      return;
    }
    setJoiningWaitlist(true);
    setErrorMsg(null);
    const { error } = await supabase.from("premium_waitlist").insert({ user_id: user.id, source: "pricing" });
    setJoiningWaitlist(false);
    // 23505 = already on the list, which is fine.
    if (error && error.code !== "23505") {
      console.error("Waitlist join failed:", error);
      setErrorMsg("Could not join the waitlist. Please try again.");
      return;
    }
    setOnWaitlist(true);
  };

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
          color: "#0d9488"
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

  const packIcon = (index: number) =>
    index === 0 ? <Zap className="h-6 w-6 text-teal-600" /> : <Award className="h-6 w-6 text-amber-500" />;

  return (
    <div className="mx-auto max-w-6xl px-4 py-12 sm:px-6 lg:px-8">

      {/* Title */}
      <div className="text-center max-w-3xl mx-auto mb-16">
        <h2 className="font-display text-4xl font-extrabold tracking-tight text-slate-900 sm:text-5xl">
          Pay Only for What You Use
        </h2>
        <p className="mt-4 text-base sm:text-lg text-slate-500">
          No subscription. Buy a pack of credits once and use them whenever you apply. One analysis uses one credit, and credits never expire.
        </p>

        {user && credits !== null && (
          <div className="mt-6 inline-flex items-center space-x-2 rounded-full bg-teal-50 border border-teal-200 px-4 py-1.5 text-sm text-teal-800">
            <Coins className="h-4 w-4" />
            <span>
              You have <strong>{credits}</strong> credit{credits === 1 ? "" : "s"}
            </span>
          </div>
        )}

        {successMsg && (
          <div className="mt-8 inline-flex items-center space-x-2 rounded-2xl bg-emerald-50 border border-emerald-200 px-6 py-3 text-sm text-emerald-800 shadow-sm">
            <span className="font-semibold">{successMsg}</span>
          </div>
        )}

        {(errorMsg || loadError) && (
          <div className="mt-8 inline-flex items-center space-x-2 rounded-2xl bg-rose-50 border border-rose-200 px-6 py-3 text-sm text-rose-800 shadow-sm">
            <span className="font-semibold">{errorMsg || loadError}</span>
          </div>
        )}
      </div>

      {/* Grid */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-8 items-stretch max-w-5xl mx-auto">
        {/* Free credits card */}
        <div className="relative flex flex-col justify-between rounded-3xl p-8 glass-panel border border-slate-200 shadow-sm">
          <div className="space-y-6 text-left">
            <div className="flex justify-between items-center">
              <h3 className="font-display text-xl font-bold uppercase tracking-wide text-slate-800">Free</h3>
              <Gift className="h-6 w-6 text-slate-400" />
            </div>
            <div className="flex items-baseline text-slate-900">
              <span className="font-display text-5xl font-black">₹0</span>
            </div>
            <p className="text-sm text-slate-500">Try it out before you buy anything.</p>
            <ul className="space-y-4 pt-6 border-t border-slate-100">
              <PackFeature>
                {signupCredits !== null ? `${signupCredits} free credits when you sign up` : "Free credits when you sign up"}
              </PackFeature>
              <PackFeature>Full keyword gap reports</PackFeature>
              <PackFeature>AI tailored resume, download as Word & PDF</PackFeature>
            </ul>
          </div>
          <div className="pt-8">
            <button
              onClick={() => setCurrentPage(user ? "dashboard" : "auth")}
              className="w-full flex items-center justify-center space-x-1.5 rounded-2xl py-3.5 text-sm font-bold bg-slate-100 hover:bg-slate-200 text-slate-700 transition-all"
            >
              <span>{user ? "Use my credits" : "Sign up free"}</span>
              <ArrowRight className="h-4 w-4" />
            </button>
          </div>
        </div>

        {packs === null && !loadError && (
          <div className="md:col-span-2 flex items-center justify-center text-slate-400">
            <Loader2 className="h-6 w-6 animate-spin" />
          </div>
        )}

        {(packs ?? []).map((pack, index) => {
          const perCredit = pack.price / pack.credits;
          const isBestValue = lowestPerCredit !== null && (packs?.length ?? 0) > 1 && perCredit === lowestPerCredit;
          return (
            <div
              key={pack.id}
              className={`relative flex flex-col justify-between rounded-3xl p-8 transition-all glass-panel border ${
                pack.highlight
                  ? "border-teal-500 ring-2 ring-teal-500/20 shadow-lg"
                  : "border-slate-200 shadow-sm hover:border-slate-300"
              }`}
            >
              {pack.highlight && (
                <span className="absolute -top-3 left-1/2 -translate-x-1/2 rounded-full bg-teal-600 px-3 py-1 text-[10px] font-bold uppercase tracking-wider text-white">
                  {isBestValue ? "Best Value" : "Most Popular"}
                </span>
              )}

              <div className="space-y-6 text-left">
                <div className="flex justify-between items-center">
                  <h3 className="font-display text-xl font-bold uppercase tracking-wide text-slate-800">{pack.name}</h3>
                  {packIcon(index)}
                </div>

                <div>
                  <div className="flex items-baseline text-slate-900">
                    <span className="font-display text-5xl font-black">₹{pack.price}</span>
                    <span className="ml-2 text-sm font-semibold text-slate-400">one-time</span>
                  </div>
                  <p className="mt-1 text-xs text-slate-400">
                    {pack.credits} credits · ₹{perCredit.toFixed(perCredit < 10 ? 2 : 0)} per analysis
                  </p>
                </div>

                {pack.description && <p className="text-sm text-slate-500">{pack.description}</p>}

                <ul className="space-y-4 pt-6 border-t border-slate-100">
                  <PackFeature>{pack.credits} resume analyses</PackFeature>
                  <PackFeature>Credits never expire</PackFeature>
                  <PackFeature>Failed analyses are refunded</PackFeature>
                  <PackFeature>Full history saved</PackFeature>
                </ul>
              </div>

              <div className="pt-8">
                <button
                  onClick={() => handleBuyPack(pack)}
                  disabled={buyingPack !== null}
                  className="w-full flex items-center justify-center space-x-1.5 rounded-2xl py-3.5 text-sm font-bold shadow-md transition-all bg-teal-600 hover:bg-teal-700 text-white shadow-teal-500/10 disabled:opacity-60"
                >
                  {buyingPack === pack.id ? (
                    <>
                      <Loader2 className="h-4 w-4 animate-spin text-white" />
                      <span>Processing...</span>
                    </>
                  ) : (
                    <>
                      <span>{user ? `Buy ${pack.credits} credits` : "Get Started"}</span>
                      <ArrowRight className="h-4 w-4" />
                    </>
                  )}
                </button>
              </div>
            </div>
          );
        })}
      </div>

      {/* Premium subscription (coming soon) */}
      <div
        id="premium"
        className="relative mt-12 max-w-5xl mx-auto overflow-hidden rounded-3xl border border-amber-300 bg-gradient-to-br from-slate-900 via-slate-800 to-teal-900 p-8 text-white shadow-xl md:p-10"
      >
        <div className="absolute -right-16 -top-16 h-56 w-56 rounded-full bg-amber-400/20 blur-3xl animate-pulse" aria-hidden="true" />
        <div className="relative grid grid-cols-1 gap-8 md:grid-cols-2 md:items-center">
          <div className="space-y-4">
            <div className="flex items-center gap-3">
              <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-amber-400 text-slate-900">
                <Crown className="h-5 w-5" />
              </span>
              <h3 className="font-display text-2xl font-black uppercase tracking-wide">Premium</h3>
              <span className="rounded-full bg-amber-400/20 border border-amber-300/40 px-3 py-1 text-[10px] font-bold uppercase tracking-wider text-amber-200">
                Coming soon
              </span>
            </div>
            <div className="flex items-baseline">
              <span className="font-display text-5xl font-black">₹{premiumPrice}</span>
              <span className="ml-2 text-sm font-semibold text-slate-300">/ month</span>
            </div>
            <p className="text-sm text-slate-300">
              Your resume passed? Premium helps you land the job: see the roles you fit, learn the skills you're missing, and practise until you're ready.
            </p>
            <button
              onClick={handleJoinWaitlist}
              disabled={onWaitlist || joiningWaitlist}
              className="flex items-center justify-center space-x-1.5 rounded-2xl bg-amber-400 px-6 py-3.5 text-sm font-bold text-slate-900 shadow-lg transition-all hover:bg-amber-300 hover:-translate-y-0.5 disabled:translate-y-0 disabled:opacity-80"
            >
              {joiningWaitlist ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : onWaitlist ? (
                <>
                  <Check className="h-4 w-4" />
                  <span>You're on the waitlist</span>
                </>
              ) : (
                <>
                  <span>{user ? "Join the waitlist" : "Sign up to join the waitlist"}</span>
                  <ArrowRight className="h-4 w-4" />
                </>
              )}
            </button>
            <p className="text-[11px] text-slate-400">No payment now. We'll let you know when Premium launches.</p>
          </div>

          <ul className="space-y-4">
            <PremiumFeature icon={<Briefcase className="h-4 w-4" />} title="Job matches">
              Roles your resume fits, with why you match, and help applying.
            </PremiumFeature>
            <PremiumFeature icon={<GraduationCap className="h-4 w-4" />} title="Skill study plans">
              Learning material for every missing skill in your report.
            </PremiumFeature>
            <PremiumFeature icon={<Trophy className="h-4 w-4" />} title="Progress dashboard">
              Earn points as you complete skills and watch your score climb.
            </PremiumFeature>
            <PremiumFeature icon={<ClipboardCheck className="h-4 w-4" />} title="Mock tests">
              Practise interview-style questions before you apply.
            </PremiumFeature>
            <PremiumFeature icon={<Coins className="h-4 w-4" />} title="Includes resume analyses">
              Keep scanning and tailoring your resume while you learn.
            </PremiumFeature>
          </ul>
        </div>
      </div>

      <p className="mt-10 text-center text-xs text-slate-400">
        Payments are processed securely by Razorpay. Credits are added as soon as your payment is confirmed.
      </p>
    </div>
  );
};

const PackFeature: React.FC<{ children: React.ReactNode }> = ({ children }) => (
  <li className="flex items-start space-x-3 text-sm">
    <Check className="h-4.5 w-4.5 text-teal-600 flex-shrink-0 mt-0.5" />
    <span className="text-slate-600 font-medium">{children}</span>
  </li>
);

const PremiumFeature: React.FC<{ icon: React.ReactNode; title: string; children: React.ReactNode }> = ({ icon, title, children }) => (
  <li className="flex items-start gap-3">
    <span className="mt-0.5 flex h-8 w-8 flex-shrink-0 items-center justify-center rounded-lg bg-white/10 text-amber-300">{icon}</span>
    <span>
      <span className="block text-sm font-bold">{title}</span>
      <span className="block text-xs text-slate-300">{children}</span>
    </span>
  </li>
);
