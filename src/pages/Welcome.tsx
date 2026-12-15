import React from "react";
import { useAuth } from "../context/AuthContext";
import { ArrowRight, Check } from "lucide-react";

interface WelcomeProps {
  setCurrentPage: (page: any) => void;
}

export const Welcome: React.FC<WelcomeProps> = ({ setCurrentPage }) => {
  const { user, profile, credits } = useAuth();
  
  const displayName = profile?.full_name || user?.user_metadata?.full_name || "there";

  const handleGetStarted = () => {
    if (user) {
      localStorage.setItem(`hasSeenWelcome_${user.id}`, "true");
    }
    setCurrentPage("dashboard");
  };

  return (
    <div className="mx-auto flex min-h-[85vh] max-w-4xl items-center px-4 py-12 sm:px-6 lg:px-8">
      <div className="w-full">
        <p className="eyebrow rise flex items-center gap-2">
          <span className="flex h-4 w-4 items-center justify-center rounded-full bg-marker"><Check className="h-2.5 w-2.5 text-ink" strokeWidth={3} /></span>
          Account ready
        </p>
        <h1 className="rise mt-5 text-5xl sm:text-7xl leading-[0.98]" style={{ "--d": "80ms" } as React.CSSProperties}>
          Welcome, <em className="capitalize marker is-on">{displayName}</em>.
          <br />
          <span className="text-slate-400">Let's get you shortlisted.</span>
        </h1>

        <div className="mt-12 grid grid-cols-1 gap-4 sm:grid-cols-3">
          {[
            ["Add your resume", "PDF or DOCX. It's read right in your browser."],
            ["Paste a real job post", "A specific posting gives a much sharper score than a generic one."],
            ["Fix and export", "Work in the missing keywords and download the rewrite as Word or PDF."],
          ].map(([t, d], i) => (
            <div key={t} className="rise card p-5" style={{ "--d": `${180 + i * 90}ms` } as React.CSSProperties}>
              <span className="font-mono text-xs text-slate-400">0{i + 1}</span>
              <h3 className="mt-3 text-2xl">{t}</h3>
              <p className="mt-1.5 text-sm leading-relaxed text-slate-600">{d}</p>
            </div>
          ))}
        </div>

        <div className="rise mt-10 flex flex-col gap-4 sm:flex-row sm:items-center" style={{ "--d": "480ms" } as React.CSSProperties}>
          <button onClick={handleGetStarted} className="btn btn-marker !px-7 !py-4 !text-base">
            Start my first scan
            <ArrowRight className="btn-arrow h-4 w-4" />
          </button>
          <p className="text-sm text-slate-500">
            You have <strong className="font-semibold text-ink">{credits ?? 0} free credit{credits === 1 ? "" : "s"}</strong>. Each scan uses one.
          </p>
        </div>
      </div>
    </div>
  );
};
