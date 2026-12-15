import React, { useState, useEffect } from "react";
import { AuthProvider, useAuth } from "./context/AuthContext";
import { Navbar } from "./components/Navbar";
import { Landing } from "./pages/Landing";
import { Auth } from "./pages/Auth";
import { Dashboard } from "./pages/Dashboard";
import { Results } from "./pages/Results";
import { History } from "./pages/History";
import { Pricing } from "./pages/Pricing";
import { Welcome } from "./pages/Welcome";
import { Legal, SiteFooter } from "./pages/Legal";
import { isLegalPage, type LegalPage } from "./config/legalPages";
import { AlertTriangle } from "lucide-react";
import { LogoMark } from "./components/ui";
import { isSupabaseConfigured, isServiceRoleKey } from "./supabaseClient";

type Page = "landing" | "auth" | "dashboard" | "results" | "history" | "pricing" | "welcome" | LegalPage;

/** Policy pages get their own link (e.g. /#/privacy) so Razorpay and visitors can open them directly. */
const pageFromHash = (): Page | null => {
  const id = window.location.hash.replace(/^#\/?/, "");
  return isLegalPage(id) ? id : null;
};

const SupabaseWarning: React.FC = () => {
  return (
    <div className="min-h-screen flex items-center justify-center px-4 py-12">
      <div className="max-w-md w-full space-y-8 card p-8 text-center">
        <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-amber-50 border border-amber-200 text-amber-600">
          <AlertTriangle className="h-7 w-7" />
        </div>
        <div className="space-y-3">
          <h2 className="font-display text-3xl text-slate-900">Supabase Connection Required</h2>
          <p className="text-sm text-slate-500 leading-relaxed">
            It looks like your local environment is not yet connected to Supabase. To run this project, configure your project keys in a <code>.env</code> file.
          </p>
        </div>

        <div className="border-t border-slate-100 pt-6 text-left space-y-4">
          <h3 className="text-xs font-bold text-slate-400 uppercase tracking-wider">Setup Instructions</h3>
          
          <div className="flex items-start space-x-3 text-xs text-slate-600">
            <span className="flex h-5 w-5 items-center justify-center rounded-full bg-teal-50 border border-teal-100 text-teal-600 font-bold">1</span>
            <span>Create a file named <code>.env</code> in the root directory.</span>
          </div>

          <div className="flex items-start space-x-3 text-xs text-slate-600">
            <span className="flex h-5 w-5 items-center justify-center rounded-full bg-teal-50 border border-teal-100 text-teal-600 font-bold">2</span>
            <div className="space-y-1">
              <span>Paste your Supabase credentials into the file:</span>
              <pre className="mt-1 bg-slate-800 text-slate-200 p-3 rounded-lg font-mono text-[10px] select-all leading-normal">
{`VITE_SUPABASE_URL=https://your-project.supabase.co
VITE_SUPABASE_ANON_KEY=eyJhbGciOiJIUzI1NiIsInR5c...`}
              </pre>
            </div>
          </div>

          <div className="flex items-start space-x-3 text-xs text-slate-600">
            <span className="flex h-5 w-5 items-center justify-center rounded-full bg-teal-50 border border-teal-100 text-teal-600 font-bold">3</span>
            <span>Restart the dev server to reload environment variables.</span>
          </div>
        </div>
      </div>
    </div>
  );
};

const ServiceKeyWarning: React.FC = () => (
  <div className="min-h-screen flex items-center justify-center px-4 py-12">
    <div className="max-w-md w-full space-y-4 card p-8 text-center">
      <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl border border-rose-200 bg-rose-50 text-rose-600">
        <AlertTriangle className="h-7 w-7" />
      </div>
      <h2 className="font-display text-3xl text-slate-900">Unsafe Supabase key</h2>
      <p className="text-sm leading-relaxed text-slate-500">
        This site was built with a <code>service_role</code> key in <code>VITE_SUPABASE_ANON_KEY</code>.
        That key would give every visitor full database access, so the app will not start.
        Set the <strong>anon public</strong> key instead, rotate the service_role key, and redeploy.
      </p>
    </div>
  </div>
);

const AppContent: React.FC = () => {
  const { user, loading } = useAuth();
  const [currentPage, setCurrentPage] = useState<Page>(() => pageFromHash() ?? "landing");
  const [analysisResult, setAnalysisResult] = useState<any>(null);

  // Basic Router Guards
  useEffect(() => {
    if (loading) return;

    const privatePages = ["dashboard", "results", "history", "welcome"];
    
    // Redirect unauthenticated users trying to access private dashboard pages
    if (!user && privatePages.includes(currentPage)) {
      setCurrentPage("landing");
      return;
    }

    // Redirect authenticated users
    if (user) {
      const hasSeenWelcome = localStorage.getItem(`hasSeenWelcome_${user.id}`);
      if (!hasSeenWelcome) {
        if (currentPage !== "welcome" && currentPage !== "pricing" && !isLegalPage(currentPage)) {
          setCurrentPage("welcome");
        }
      } else {
        if (currentPage === "landing" || currentPage === "auth" || currentPage === "welcome") {
          setCurrentPage("dashboard");
        }
      }
    }
  }, [user, loading, currentPage]);

  // Keep the address bar in sync with policy pages, and follow back/forward.
  useEffect(() => {
    const onHash = () => {
      const p = pageFromHash();
      if (p) setCurrentPage(p);
    };
    window.addEventListener("hashchange", onHash);
    return () => window.removeEventListener("hashchange", onHash);
  }, []);

  useEffect(() => {
    if (isLegalPage(currentPage)) {
      if (pageFromHash() !== currentPage) window.location.hash = `/${currentPage}`;
      window.scrollTo(0, 0);
    } else if (window.location.hash) {
      history.replaceState(null, "", window.location.pathname + window.location.search);
    }
  }, [currentPage]);

  // Reset scroll lock on page change
  useEffect(() => {
    document.body.style.overflow = "";
    document.documentElement.style.overflow = "";
  }, [currentPage]);

  if (loading) {
    return (
      <div className="flex h-screen w-screen items-center justify-center">
        <div className="flex flex-col items-center gap-5">
          <div className="animate-pulse-slow"><LogoMark className="h-12 w-12" /></div>
          <p className="eyebrow">Opening your workspace</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen flex flex-col">
      <Navbar currentPage={currentPage} setCurrentPage={setCurrentPage} />
      <main className="flex-grow">
        {currentPage === "landing" && <Landing setCurrentPage={setCurrentPage} />}
        {currentPage === "auth" && <Auth setCurrentPage={setCurrentPage} />}
        {currentPage === "welcome" && <Welcome setCurrentPage={setCurrentPage} />}
        {currentPage === "dashboard" && (
          <Dashboard 
            setCurrentPage={setCurrentPage} 
            setAnalysisResult={setAnalysisResult} 
          />
        )}
        {currentPage === "results" && (
          <Results 
            result={analysisResult} 
            setCurrentPage={setCurrentPage} 
          />
        )}
        {currentPage === "history" && (
          <History 
            setCurrentPage={setCurrentPage} 
            setAnalysisResult={setAnalysisResult} 
          />
        )}
        {currentPage === "pricing" && <Pricing setCurrentPage={setCurrentPage} />}
        {isLegalPage(currentPage) && <Legal page={currentPage} setCurrentPage={setCurrentPage} />}
      </main>
      {currentPage !== "landing" && <SiteFooter setCurrentPage={setCurrentPage} />}
    </div>
  );
};

export default function App() {
  if (isServiceRoleKey) {
    return <ServiceKeyWarning />;
  }

  if (!isSupabaseConfigured) {
    return <SupabaseWarning />;
  }

  return (
    <AuthProvider>
      <AppContent />
    </AuthProvider>
  );
}
