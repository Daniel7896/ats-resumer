import React, { useState } from "react";
import { supabase } from "../supabaseClient";
import { Mail, AlertCircle, ArrowRight, Loader2 } from "lucide-react";

interface AuthProps {
  setCurrentPage: (page: any) => void;
}

export const Auth: React.FC<AuthProps> = ({ setCurrentPage }) => {
  const [isSignUp, setIsSignUp] = useState(false);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [fullName, setFullName] = useState("");
  
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);
  
  // ── Inline Validation State ───────────────────────────────────────────────
  const [validationErrors, setValidationErrors] = useState<{
    fullName?: string;
    email?: string;
    password?: string;
  }>({});

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setSuccessMsg(null);
    setValidationErrors({});

    // ── Custom Validation checks (Prevents native browser tooltips) ─────────
    const errors: { fullName?: string; email?: string; password?: string } = {};

    if (isSignUp && !fullName.trim()) {
      errors.fullName = "Please enter your Full Name.";
    }
    if (!email.trim()) {
      errors.email = "Please enter your Email Address.";
    } else if (!/\S+@\S+\.\S+/.test(email)) {
      errors.email = "Please enter a valid Email Address (e.g. you@example.com).";
    }
    if (!password) {
      errors.password = "Please enter your Password.";
    } else if (isSignUp && password.length < 6) {
      errors.password = "Password must be at least 6 characters long.";
    }

    if (Object.keys(errors).length > 0) {
      setValidationErrors(errors);
      return;
    }

    setLoading(true);

    try {
      if (isSignUp) {
        // Sign Up Flow
        const { data, error } = await supabase.auth.signUp({
          email,
          password,
          options: {
            data: {
              full_name: fullName || "User",
            },
          },
        });

        if (error) throw error;
        
        if (data.session) {
          // If auto-signed in, user is automatically logged in.
          // App.tsx router guards will redirect them to welcome page.
        } else {
          setSuccessMsg("Account created! Please check your email for a verification link or sign in.");
        }
      } else {
        // Sign In Flow
        const { error } = await supabase.auth.signInWithPassword({
          email,
          password,
        });

        if (error) throw error;
        // AuthContext will update user state automatically, redirect user to dashboard
        setCurrentPage("dashboard");
      }
    } catch (err: any) {
      console.error("Auth error:", err);
      setErrorMsg(err.message || "An authentication error occurred.");
    } finally {
      setLoading(false);
    }
  };


  const fieldError = (msg?: string) =>
    msg ? (
      <p className="mt-1.5 flex items-center gap-1.5 text-xs font-medium text-pen">
        <AlertCircle className="h-3.5 w-3.5 flex-shrink-0" />
        {msg}
      </p>
    ) : null;

  const toggleMode = () => {
    setIsSignUp(!isSignUp);
    setErrorMsg(null);
    setSuccessMsg(null);
    setValidationErrors({});
  };

  return (
    <div className="mx-auto flex min-h-[85vh] max-w-6xl items-center px-4 py-10 sm:px-6 lg:px-8">
      <div className="grid w-full grid-cols-1 items-center gap-14 lg:grid-cols-2">
        {/* Left: what you get */}
        <div className="hidden lg:block rise">
          <p className="eyebrow">ATS Resumer</p>
          <h1 className="mt-4 text-5xl leading-[1.02]">
            See your resume the way <em className="marker is-on">the robot</em> does.
          </h1>
          <ul className="mt-10 space-y-6 max-w-md">
            {[
              ["Score it", "A 0 to 100 match against the exact job you want."],
              ["Fill the gaps", "The skills and tools the job asks for that your resume doesn't mention."],
              ["Send a better version", "A rewrite with stronger verbs and numbers, ready to edit and export."],
            ].map(([t, d], i) => (
              <li key={t} className="flex gap-4">
                <span className="font-display text-3xl leading-none text-slate-300">{i + 1}</span>
                <div>
                  <p className="font-medium text-ink">{t}</p>
                  <p className="mt-0.5 text-sm text-slate-500">{d}</p>
                </div>
              </li>
            ))}
          </ul>
        </div>

        {/* Right: form */}
        <div className="flex justify-center lg:justify-end">
          <div className="rise card w-full max-w-md p-7 sm:p-9" style={{ "--d": "80ms" } as React.CSSProperties}>
            <h2 className="text-4xl">{isSignUp ? "Create your account" : "Welcome back"}</h2>
            <p className="mt-2 text-sm text-slate-500">
              {isSignUp ? "Free scans on signup. No card needed." : "Sign in to run a scan or open your history."}
            </p>

            {errorMsg && (
              <div role="alert" className="pop mt-6 flex items-start gap-2.5 rounded-xl border border-pen/25 bg-rose-50 p-3.5 text-sm text-rose-800">
                <AlertCircle className="h-4 w-4 text-pen flex-shrink-0 mt-0.5" />
                <span>{errorMsg}</span>
              </div>
            )}
            {successMsg && (
              <div role="status" className="pop mt-6 flex items-start gap-2.5 rounded-xl border border-teal-200 bg-teal-50 p-3.5 text-sm text-teal-800">
                <Mail className="h-4 w-4 flex-shrink-0 mt-0.5" />
                <span>{successMsg}</span>
              </div>
            )}

            <form onSubmit={handleSubmit} className="mt-7 space-y-5" noValidate>
              {isSignUp && (
                <div className="rise">
                  <label htmlFor="full-name" className="mb-1.5 block text-sm font-medium text-ink">Full name</label>
                  <input
                    id="full-name" name="name" type="text" autoComplete="name"
                    value={fullName} onChange={(e) => setFullName(e.target.value)}
                    className="field px-4 py-3" placeholder="Priya Nair"
                  />
                  {fieldError(validationErrors.fullName)}
                </div>
              )}

              <div>
                <label htmlFor="email-address" className="mb-1.5 block text-sm font-medium text-ink">Email</label>
                <input
                  id="email-address" name="email" type="email" autoComplete="email"
                  value={email} onChange={(e) => setEmail(e.target.value)}
                  className="field px-4 py-3" placeholder="you@example.com"
                />
                {fieldError(validationErrors.email)}
              </div>

              <div>
                <label htmlFor="password-field" className="mb-1.5 block text-sm font-medium text-ink">Password</label>
                <input
                  id="password-field" name="password" type="password"
                  autoComplete={isSignUp ? "new-password" : "current-password"}
                  value={password} onChange={(e) => setPassword(e.target.value)}
                  className="field px-4 py-3" placeholder={isSignUp ? "At least 6 characters" : "Your password"}
                />
                {fieldError(validationErrors.password)}
              </div>

              <button type="submit" disabled={loading} className="btn btn-ink w-full !py-3.5">
                {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : null}
                {loading ? "One moment" : isSignUp ? "Create account" : "Sign in"}
                {!loading && <ArrowRight className="btn-arrow h-4 w-4" />}
              </button>
            </form>

            <p className="mt-6 text-center text-sm text-slate-500">
              {isSignUp ? "Already have an account?" : "New here?"}{" "}
              <button onClick={toggleMode} className="font-medium text-ink underline decoration-marker decoration-[3px] underline-offset-4 hover:decoration-ink">
                {isSignUp ? "Sign in" : "Create a free account"}
              </button>
            </p>
          </div>
        </div>
      </div>
    </div>
  );
};
