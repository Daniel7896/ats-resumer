import React, { useEffect, useState } from "react";
import { Lock, Sparkles, Briefcase, GraduationCap, ArrowRight } from "lucide-react";
import { supabase } from "../supabaseClient";

export interface JobMatchPreview {
  count: number;
  best_fit: number;
  top_role: string;
}

export interface MatchingRole {
  title: string;
  fit_score: number;
  reason: string;
  skills_to_build: string[];
}

interface PremiumTeaserProps {
  score: number;
  historyId?: string | null;
  preview?: JobMatchPreview | null;
  /** Only present for Premium users: the server never sends it to anyone else. */
  matchingRoles?: MatchingRole[] | null;
  missingKeywords: string[];
  setCurrentPage: (page: any) => void;
}

/** Score at which we treat a resume as "passing" and show job matches. */
export const GOOD_SCORE = 70;

const goToPremium = (setCurrentPage: PremiumTeaserProps["setCurrentPage"]) => {
  sessionStorage.setItem("scrollToPremium", "1");
  setCurrentPage("pricing");
};

/*
 * Upsell card on the results page.
 *
 * Security note: the locked rows below are drawn from placeholder bars, not
 * from real data hidden with CSS blur. Free users only ever receive the
 * preview (count, best fit %, top role title); the full list stays in a
 * database table that only Premium users can read.
 */
export const PremiumTeaser: React.FC<PremiumTeaserProps> = ({
  score, historyId, preview, matchingRoles, missingKeywords, setCurrentPage,
}) => {
  const [roles, setRoles] = useState<MatchingRole[] | null>(matchingRoles ?? null);

  // Reopened reports: Premium users can load their full list from the database.
  // For everyone else the row-level security policy returns nothing.
  useEffect(() => {
    if (roles || !historyId || !preview) return;
    let cancelled = false;
    supabase
      .from("premium_job_matches")
      .select("roles")
      .eq("history_id", historyId)
      .maybeSingle()
      .then(({ data }) => {
        if (!cancelled && data && Array.isArray(data.roles)) setRoles(data.roles as MatchingRole[]);
      });
    return () => { cancelled = true; };
  }, [roles, historyId, preview]);

  // ── Premium: show everything ──
  if (roles && roles.length > 0) {
    return (
      <div className="rounded-2xl border border-teal-200 bg-white p-5 shadow-sm space-y-3">
        <div className="flex items-center space-x-2">
          <Briefcase className="h-4 w-4 text-teal-600" />
          <span className="text-xs font-bold text-slate-800 uppercase tracking-wider">Roles that fit you</span>
        </div>
        <ul className="space-y-3">
          {roles.map((r, i) => (
            <li key={i} className="rounded-xl border border-slate-100 p-3">
              <div className="flex items-center justify-between gap-2">
                <span className="text-sm font-bold text-slate-800">{r.title}</span>
                <span className="text-xs font-bold text-teal-700">{r.fit_score}% fit</span>
              </div>
              <p className="mt-1 text-[11px] text-slate-500 leading-relaxed">{r.reason}</p>
              {r.skills_to_build.length > 0 && (
                <div className="mt-2 flex flex-wrap gap-1">
                  {r.skills_to_build.map((s, j) => (
                    <span key={j} className="text-[10px] rounded-md bg-amber-50 border border-amber-100 px-1.5 py-0.5 text-amber-700 font-medium">
                      Learn: {s}
                    </span>
                  ))}
                </div>
              )}
            </li>
          ))}
        </ul>
      </div>
    );
  }

  const passed = score >= GOOD_SCORE && preview && preview.count > 0;

  // ── Good score: job match teaser ──
  if (passed) {
    const lockedRows = Math.min(Math.max(preview.count - 1, 1), 4);
    return (
      <div className="relative overflow-hidden rounded-2xl border border-teal-200 bg-gradient-to-br from-teal-50 via-white to-amber-50 p-5 shadow-sm">
        <div className="flex items-center space-x-2">
          <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-teal-600 text-white">
            <Sparkles className="h-3.5 w-3.5 animate-pulse" />
          </span>
          <span className="text-[11px] font-bold uppercase tracking-wider text-teal-700">Your resume passed</span>
        </div>

        <h4 className="mt-3 font-display text-lg font-black text-slate-900 leading-snug">
          {preview.count} role{preview.count === 1 ? "" : "s"} match your skills
        </h4>
        <p className="mt-1 text-[11px] text-slate-500">
          Based on your resume, these are the kinds of jobs you can apply for today.
        </p>

        <ul className="mt-4 space-y-2">
          {/* First match is free, as a taste */}
          <li className="flex items-center justify-between rounded-xl border border-teal-100 bg-white px-3 py-2.5">
            <span className="flex items-center space-x-2 min-w-0">
              <Briefcase className="h-3.5 w-3.5 flex-shrink-0 text-teal-600" />
              <span className="truncate text-xs font-bold text-slate-800">{preview.top_role}</span>
            </span>
            <span className="ml-2 flex-shrink-0 rounded-full bg-emerald-50 px-2 py-0.5 text-[10px] font-bold text-emerald-700">
              {preview.best_fit}% fit
            </span>
          </li>

          {/* Locked rows: placeholder bars only, no hidden data */}
          {Array.from({ length: lockedRows }).map((_, i) => (
            <li
              key={i}
              aria-hidden="true"
              className="flex items-center justify-between rounded-xl border border-slate-100 bg-white/70 px-3 py-2.5 select-none"
            >
              <span className="flex items-center space-x-2">
                <Lock className="h-3.5 w-3.5 text-slate-300" />
                <span className="h-2.5 rounded-full bg-slate-200 blur-[2px]" style={{ width: `${70 + ((i * 37) % 50)}px` }} />
              </span>
              <span className="h-4 w-12 rounded-full bg-slate-100 blur-[2px]" />
            </li>
          ))}
        </ul>

        <ul className="mt-4 space-y-1 text-[11px] text-slate-600">
          <li>✓ Every matching role, with why you fit</li>
          <li>✓ Skills to learn for each role, with study material</li>
          <li>✓ Progress points and mock tests</li>
        </ul>

        <button
          onClick={() => goToPremium(setCurrentPage)}
          className="mt-4 flex w-full items-center justify-center space-x-1.5 rounded-xl bg-teal-600 py-2.5 text-xs font-bold text-white shadow-md shadow-teal-500/20 transition-all hover:bg-teal-700 hover:-translate-y-0.5"
        >
          <Lock className="h-3.5 w-3.5" />
          <span>Unlock with Premium</span>
          <ArrowRight className="h-3.5 w-3.5" />
        </button>
        <p className="mt-2 text-center text-[10px] text-slate-400">Premium is coming soon. Join the waitlist for early access.</p>
      </div>
    );
  }

  // ── Lower score: skill-gap teaser ──
  const gaps = missingKeywords.slice(0, 3);
  return (
    <div className="rounded-2xl border border-amber-200 bg-gradient-to-br from-amber-50 to-white p-5 shadow-sm">
      <div className="flex items-center space-x-2">
        <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-amber-500 text-white">
          <GraduationCap className="h-3.5 w-3.5" />
        </span>
        <span className="text-[11px] font-bold uppercase tracking-wider text-amber-700">Reach {GOOD_SCORE}+ to unlock job matches</span>
      </div>
      <p className="mt-3 text-xs text-slate-600 leading-relaxed">
        Close these gaps and we'll show you the roles your resume fits.
      </p>
      {gaps.length > 0 && (
        <ul className="mt-3 space-y-1.5">
          {gaps.map((kw, i) => (
            <li key={i} className="flex items-center justify-between rounded-lg border border-amber-100 bg-white px-3 py-2">
              <span className="truncate text-xs font-semibold text-slate-700">{kw}</span>
              <span className="ml-2 flex flex-shrink-0 items-center space-x-1 text-[10px] font-bold text-slate-400">
                <Lock className="h-3 w-3" />
                <span>Study plan</span>
              </span>
            </li>
          ))}
        </ul>
      )}
      <button
        onClick={() => goToPremium(setCurrentPage)}
        className="mt-4 flex w-full items-center justify-center space-x-1.5 rounded-xl border border-amber-300 bg-white py-2.5 text-xs font-bold text-amber-700 transition-colors hover:bg-amber-50"
      >
        <span>See what Premium includes</span>
        <ArrowRight className="h-3.5 w-3.5" />
      </button>
    </div>
  );
};
