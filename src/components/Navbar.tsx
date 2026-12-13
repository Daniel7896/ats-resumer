import React, { useState } from "react";
import { useAuth } from "../context/AuthContext";
import { Menu, X, FileText, History, DollarSign, LogOut, LayoutDashboard, LogIn, Coins } from "lucide-react";

interface NavbarProps {
  currentPage: string;
  setCurrentPage: (page: any) => void;
}

export const Navbar: React.FC<NavbarProps> = ({ currentPage, setCurrentPage }) => {
  const { user, credits, signOut } = useAuth();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const handleNav = (page: string) => {
    setCurrentPage(page);
    setMobileMenuOpen(false);
  };

  const creditsLabel = credits === null ? null : `${credits} credit${credits === 1 ? "" : "s"}`;
  const lowCredits = credits !== null && credits <= 1;

  return (
    <nav className="glass-panel sticky top-0 z-50 w-full border-b border-slate-200 bg-white/75">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="flex h-16 justify-between items-center">
          
          {/* Logo / Brand */}
          <div 
            onClick={() => handleNav(user ? "dashboard" : "landing")} 
            className="flex cursor-pointer items-center space-x-2 font-display text-xl font-bold tracking-tight text-slate-900"
          >
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-teal-600 text-white shadow-md shadow-teal-500/20">
              <FileText className="h-5 w-5" />
            </div>
            <span className="bg-gradient-to-r from-teal-600 to-cyan-600 bg-clip-text text-transparent">
              ATS Resumer
            </span>
          </div>

          {/* Desktop Navigation */}
          <div className="hidden md:flex items-center space-x-1">
            {user ? (
              <>
                <button
                  onClick={() => handleNav("dashboard")}
                  className={`flex items-center space-x-1.5 rounded-lg px-3.5 py-2 text-sm font-medium transition-colors ${
                    currentPage === "dashboard" || currentPage === "results"
                      ? "bg-teal-50 text-teal-700"
                      : "text-slate-600 hover:bg-slate-100 hover:text-slate-900"
                  }`}
                >
                  <LayoutDashboard className="h-4 w-4" />
                  <span>Dashboard</span>
                </button>

                <button
                  onClick={() => handleNav("history")}
                  className={`flex items-center space-x-1.5 rounded-lg px-3.5 py-2 text-sm font-medium transition-colors ${
                    currentPage === "history"
                      ? "bg-teal-50 text-teal-700"
                      : "text-slate-600 hover:bg-slate-100 hover:text-slate-900"
                  }`}
                >
                  <History className="h-4 w-4" />
                  <span>History</span>
                </button>

                <button
                  onClick={() => handleNav("pricing")}
                  className={`flex items-center space-x-1.5 rounded-lg px-3.5 py-2 text-sm font-medium transition-colors ${
                    currentPage === "pricing"
                      ? "bg-teal-50 text-teal-700"
                      : "text-slate-600 hover:bg-slate-100 hover:text-slate-900"
                  }`}
                >
                  <DollarSign className="h-4 w-4" />
                  <span>Pricing</span>
                </button>
              </>
            ) : (
              <>
                <button
                  onClick={() => handleNav("landing")}
                  className="rounded-lg px-3.5 py-2 text-sm font-medium text-slate-600 hover:bg-slate-100 hover:text-slate-900 transition-colors"
                >
                  Features
                </button>
                <button
                  onClick={() => handleNav("pricing")}
                  className="rounded-lg px-3.5 py-2 text-sm font-medium text-slate-600 hover:bg-slate-100 hover:text-slate-900 transition-colors"
                >
                  Pricing
                </button>
              </>
            )}
          </div>

          {/* User Status / Action Buttons */}
          <div className="hidden md:flex items-center space-x-4">
            {user ? (
              <div className="flex items-center space-x-3.5">
                {/* Credit balance: click to buy more */}
                {creditsLabel && (
                  <button
                    onClick={() => handleNav("pricing")}
                    title="Credits never expire. Click to buy more."
                    className={`inline-flex items-center space-x-1.5 rounded-full border px-3 py-1 text-xs font-semibold transition-colors ${
                      lowCredits
                        ? "bg-amber-50 text-amber-800 border-amber-200 hover:bg-amber-100"
                        : "bg-teal-50 text-teal-800 border-teal-200 hover:bg-teal-100"
                    }`}
                  >
                    <Coins className="h-3.5 w-3.5" />
                    <span>{creditsLabel}</span>
                  </button>
                )}

                {/* Log Out */}
                <button
                  onClick={signOut}
                  className="flex items-center space-x-1.5 rounded-lg border border-slate-200 px-3.5 py-2 text-sm font-medium text-slate-600 hover:bg-slate-50 hover:text-slate-900 transition-colors"
                >
                  <LogOut className="h-4 w-4" />
                  <span>Log Out</span>
                </button>
              </div>
            ) : (
              <button
                onClick={() => handleNav("auth")}
                className="flex items-center space-x-1.5 rounded-lg bg-teal-600 px-4.5 py-2 text-sm font-semibold text-white shadow-md shadow-teal-500/10 hover:bg-teal-700 transition-colors"
              >
                <LogIn className="h-4 w-4" />
                <span>Sign In</span>
              </button>
            )}
          </div>

          {/* Mobile menu toggle */}
          <div className="flex md:hidden">
            <button
              onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
              className="inline-flex items-center justify-center rounded-lg p-2 text-slate-500 hover:bg-slate-100 hover:text-slate-700 focus:outline-none"
            >
              {mobileMenuOpen ? <X className="h-6 w-6" /> : <Menu className="h-6 w-6" />}
            </button>
          </div>
        </div>
      </div>

      {/* Mobile Drawer menu */}
      {mobileMenuOpen && (
        <div className="md:hidden border-t border-slate-100 bg-white/95 px-4 pt-2 pb-4 space-y-1.5 shadow-lg">
          {user ? (
            <>
              <button
                onClick={() => handleNav("dashboard")}
                className={`flex w-full items-center space-x-2 rounded-lg px-3 py-2 text-base font-medium ${
                  currentPage === "dashboard" ? "bg-teal-50 text-teal-700" : "text-slate-600"
                }`}
              >
                <LayoutDashboard className="h-5 w-5" />
                <span>Dashboard</span>
              </button>
              <button
                onClick={() => handleNav("history")}
                className={`flex w-full items-center space-x-2 rounded-lg px-3 py-2 text-base font-medium ${
                  currentPage === "history" ? "bg-teal-50 text-teal-700" : "text-slate-600"
                }`}
              >
                <History className="h-5 w-5" />
                <span>History</span>
              </button>
              <button
                onClick={() => handleNav("pricing")}
                className={`flex w-full items-center space-x-2 rounded-lg px-3 py-2 text-base font-medium ${
                  currentPage === "pricing" ? "bg-teal-50 text-teal-700" : "text-slate-600"
                }`}
              >
                <DollarSign className="h-5 w-5" />
                <span>Pricing</span>
              </button>
              
              <div className="border-t border-slate-100 my-2 pt-2">
                {creditsLabel && (
                  <div className="px-3 py-1 text-sm font-medium text-slate-500">
                    Balance: <span className="font-bold text-teal-600">{creditsLabel}</span>
                  </div>
                )}
                <button
                  onClick={signOut}
                  className="flex w-full items-center space-x-2 rounded-lg px-3 py-2 text-base font-medium text-red-600 hover:bg-red-50 mt-2"
                >
                  <LogOut className="h-5 w-5" />
                  <span>Log Out</span>
                </button>
              </div>
            </>
          ) : (
            <>
              <button
                onClick={() => handleNav("landing")}
                className="flex w-full items-center rounded-lg px-3 py-2 text-base font-medium text-slate-600"
              >
                Features
              </button>
              <button
                onClick={() => handleNav("pricing")}
                className="flex w-full items-center rounded-lg px-3 py-2 text-base font-medium text-slate-600"
              >
                Pricing
              </button>
              <button
                onClick={() => handleNav("auth")}
                className="flex w-full justify-center items-center space-x-2 rounded-lg bg-teal-600 px-3 py-2.5 text-base font-semibold text-white mt-4"
              >
                <LogIn className="h-5 w-5" />
                <span>Sign In</span>
              </button>
            </>
          )}
        </div>
      )}
    </nav>
  );
};
