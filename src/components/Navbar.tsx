import React, { useEffect, useState } from "react";
import { useAuth } from "../context/AuthContext";
import { Menu, X, LogOut, ArrowRight } from "lucide-react";
import { Wordmark } from "./ui";

interface NavbarProps {
  currentPage: string;
  setCurrentPage: (page: any) => void;
}

export const Navbar: React.FC<NavbarProps> = ({ currentPage, setCurrentPage }) => {
  const { user, credits, signOut } = useAuth();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 8);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  const handleNav = (page: string) => {
    setCurrentPage(page);
    setMobileMenuOpen(false);
    window.scrollTo({ top: 0 });
  };

  const lowCredits = credits !== null && credits <= 1;

  const links = user
    ? [
        { id: "dashboard", label: "New scan", active: currentPage === "dashboard" || currentPage === "results" },
        { id: "history", label: "History", active: currentPage === "history" },
        { id: "pricing", label: "Credits", active: currentPage === "pricing" },
      ]
    : [
        { id: "landing", label: "How it works", active: currentPage === "landing" },
        { id: "pricing", label: "Pricing", active: currentPage === "pricing" },
      ];

  return (
    <nav
      className={`sticky top-0 z-50 w-full transition-[background-color,box-shadow,border-color] duration-300 border-b ${
        scrolled || mobileMenuOpen
          ? "bg-paper/85 backdrop-blur-md border-ink/10 shadow-[0_8px_24px_-20px_rgba(23,32,27,.5)]"
          : "bg-paper/0 border-transparent"
      }`}
    >
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="flex h-16 items-center justify-between">
          <Wordmark onClick={() => handleNav(user ? "dashboard" : "landing")} />

          {/* Desktop links */}
          <div className="hidden md:flex items-center gap-1">
            {links.map((l) => (
              <button
                key={l.id}
                onClick={() => handleNav(l.id)}
                aria-current={l.active ? "page" : undefined}
                className={`relative px-3.5 py-2 text-sm font-medium transition-colors ${
                  l.active ? "text-ink" : "text-slate-500 hover:text-ink"
                }`}
              >
                <span className={`marker ${l.active ? "is-on" : ""}`}>{l.label}</span>
              </button>
            ))}
          </div>

          {/* Right side */}
          <div className="hidden md:flex items-center gap-3">
            {user ? (
              <>
                {credits !== null && (
                  <button
                    onClick={() => handleNav("pricing")}
                    title="Credits never expire. Click to buy more."
                    className={`group inline-flex items-center gap-2 rounded-full border px-3 py-1.5 text-xs font-medium transition-colors ${
                      lowCredits
                        ? "border-pen/30 bg-rose-50 text-rose-700 hover:bg-rose-100"
                        : "border-ink/15 bg-sheet text-ink hover:border-ink/30"
                    }`}
                  >
                    <span className={`h-1.5 w-1.5 rounded-full ${lowCredits ? "bg-pen live-dot" : "bg-teal-500"}`} />
                    <span className="font-mono tabular-nums">{credits}</span>
                    <span>{credits === 1 ? "credit left" : "credits left"}</span>
                  </button>
                )}
                <button
                  onClick={signOut}
                  title="Log out"
                  className="inline-flex h-9 w-9 items-center justify-center rounded-full text-slate-500 hover:bg-ink/5 hover:text-ink transition-colors"
                >
                  <LogOut className="h-4 w-4" />
                  <span className="sr-only">Log out</span>
                </button>
              </>
            ) : (
              <>
                <button onClick={() => handleNav("auth")} className="px-3 py-2 text-sm font-medium text-slate-600 hover:text-ink transition-colors">
                  Sign in
                </button>
                <button onClick={() => handleNav("auth")} className="btn btn-ink !py-2 !px-4 !text-sm">
                  Try it free
                  <ArrowRight className="btn-arrow h-4 w-4" />
                </button>
              </>
            )}
          </div>

          {/* Mobile toggle */}
          <div className="flex items-center gap-2 md:hidden">
            {user && credits !== null && (
              <span className={`font-mono text-xs rounded-full border px-2.5 py-1 ${lowCredits ? "border-pen/30 text-rose-700 bg-rose-50" : "border-ink/15 text-ink bg-sheet"}`}>
                {credits} credits
              </span>
            )}
            <button
              onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
              aria-expanded={mobileMenuOpen}
              aria-label="Menu"
              className="inline-flex h-10 w-10 items-center justify-center rounded-full text-ink hover:bg-ink/5"
            >
              {mobileMenuOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
            </button>
          </div>
        </div>
      </div>

      {/* Mobile drawer */}
      {mobileMenuOpen && (
        <div className="md:hidden border-t border-ink/10 bg-paper px-4 pt-3 pb-5">
          <div className="space-y-1">
            {links.map((l, i) => (
              <button
                key={l.id}
                onClick={() => handleNav(l.id)}
                className="rise flex w-full items-center justify-between rounded-xl px-3 py-3 text-left font-display text-2xl text-ink hover:bg-ink/5"
                style={{ "--d": `${i * 50}ms` } as React.CSSProperties}
              >
                <span className={`marker ${l.active ? "is-on" : ""}`}>{l.label}</span>
                <ArrowRight className="h-4 w-4 text-slate-400" />
              </button>
            ))}
          </div>
          <div className="mt-4 border-t border-ink/10 pt-4">
            {user ? (
              <button onClick={signOut} className="flex w-full items-center gap-2 rounded-xl px-3 py-2.5 text-sm font-medium text-rose-700 hover:bg-rose-50">
                <LogOut className="h-4 w-4" />
                Log out
              </button>
            ) : (
              <button onClick={() => handleNav("auth")} className="btn btn-ink w-full">
                Sign in or create account
                <ArrowRight className="btn-arrow h-4 w-4" />
              </button>
            )}
          </div>
        </div>
      )}
    </nav>
  );
};
