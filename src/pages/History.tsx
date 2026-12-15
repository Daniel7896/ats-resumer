import React, { useEffect, useState } from "react";
import { useAuth } from "../context/AuthContext";
import { supabase } from "../supabaseClient";
import { Trash2, ArrowRight, RefreshCw, Search } from "lucide-react";
import { PaperStack, scoreTone } from "../components/ui";

interface HistoryRecord {
  id: string;
  resume_filename: string;
  job_description: string;
  ats_score: number;
  matched_keywords: string[];
  missing_keywords: string[];
  rewritten_resume: string;
  section_feedback?: { summary?: string; experience?: string; skills?: string } | null;
  created_at: string;
}

const FEEDBACK_FALLBACK = "Detailed feedback was not saved for this older report. Run a new analysis to get section feedback.";

interface HistoryProps {
  setCurrentPage: (page: any) => void;
  setAnalysisResult: (result: any) => void;
}

export const History: React.FC<HistoryProps> = ({ setCurrentPage, setAnalysisResult }) => {
  const { user } = useAuth();
  const [historyList, setHistoryList] = useState<HistoryRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [query, setQuery] = useState("");

  const q = query.trim().toLowerCase();
  const visibleHistory = q
    ? historyList.filter((item) =>
        item.resume_filename.toLowerCase().includes(q) ||
        item.job_description.toLowerCase().includes(q))
    : historyList;

  const fetchHistory = async () => {
    if (!user) return;
    setLoading(true);
    try {
      const { data, error } = await supabase
        .from("resume_history")
        .select("*")
        .order("created_at", { ascending: false });

      if (error) throw error;
      setHistoryList((data as HistoryRecord[]) || []);
    } catch (err) {
      console.error("Error fetching history:", err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchHistory();
  }, [user]);

  const handleDelete = async (id: string, e: React.MouseEvent) => {
    e.stopPropagation(); // Avoid triggering open report
    if (!confirm("Are you sure you want to delete this analysis record?")) return;
    
    setDeletingId(id);
    try {
      const { error } = await supabase
        .from("resume_history")
        .delete()
        .eq("id", id);

      if (error) throw error;
      setHistoryList((prev) => prev.filter((item) => item.id !== id));
    } catch (err) {
      console.error("Failed to delete record:", err);
    } finally {
      setDeletingId(null);
    }
  };

  const handleOpenReport = (record: HistoryRecord) => {
    setAnalysisResult({
      ats_score: record.ats_score,
      matched_keywords: record.matched_keywords,
      missing_keywords: record.missing_keywords,
      section_feedback: {
        summary: record.section_feedback?.summary || FEEDBACK_FALLBACK,
        experience: record.section_feedback?.experience || FEEDBACK_FALLBACK,
        skills: record.section_feedback?.skills || FEEDBACK_FALLBACK,
      },
      rewritten_resume: record.rewritten_resume,
      resume_filename: record.resume_filename,
      created_at: record.created_at
    });
    setCurrentPage("results");
  };

  const formatDate = (isoString: string) => {
    const d = new Date(isoString);
    return d.toLocaleDateString(undefined, {
      year: "numeric",
      month: "short",
      day: "numeric"
    });
  };

  if (loading) {
    return (
      <div className="mx-auto max-w-5xl px-4 py-8 sm:px-6 lg:px-8 lg:py-12" aria-busy="true">
        <div className="skeleton h-4 w-24" />
        <div className="skeleton mt-4 h-12 w-72" />
        <div className="mt-10 space-y-3">
          {[0, 1, 2].map((i) => (
            <div key={i} className="card flex items-center gap-5 p-5">
              <div className="skeleton h-12 w-14" />
              <div className="flex-1 space-y-2">
                <div className="skeleton h-4 w-1/3" />
                <div className="skeleton h-3 w-2/3" />
              </div>
            </div>
          ))}
        </div>
        <span className="sr-only">Loading your history</span>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-5xl px-4 py-8 sm:px-6 lg:px-8 lg:py-12">
      <div className="rise mb-8 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="eyebrow">History</p>
          <h1 className="mt-3 text-4xl sm:text-5xl leading-[1.05]">
            Your scans{historyList.length > 0 && <span className="text-slate-400"> · {historyList.length}</span>}
          </h1>
          <p className="mt-2 text-slate-600">Open any report to see its keywords, notes and rewrite again.</p>
        </div>
        <button onClick={fetchHistory} className="btn btn-line !py-2 !px-3.5 !text-sm self-start sm:self-auto">
          <RefreshCw className="h-3.5 w-3.5" />
          Refresh
        </button>
      </div>

      {historyList.length === 0 ? (
        <div className="rise card mx-auto max-w-lg px-8 py-14 text-center">
          <PaperStack className="mx-auto h-24 w-24" />
          <h2 className="mt-5 text-3xl">Nothing here yet</h2>
          <p className="mx-auto mt-2 max-w-sm text-slate-600">
            Every scan you run is saved here, so you can compare versions of your resume across jobs.
          </p>
          <button onClick={() => setCurrentPage("dashboard")} className="btn btn-marker mt-7">
            Run your first scan
            <ArrowRight className="btn-arrow h-4 w-4" />
          </button>
        </div>
      ) : (
        <div className="space-y-3">
          <div className="relative rise" style={{ "--d": "60ms" } as React.CSSProperties}>
            <Search className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search by file name or job"
              aria-label="Search history"
              className="field py-3 pl-11 pr-4"
            />
          </div>

          {visibleHistory.length === 0 && (
            <p className="py-10 text-center text-slate-500">No scans match "{query}".</p>
          )}

          <ul className="space-y-3">
            {visibleHistory.map((item, i) => {
              const tone = scoreTone(item.ats_score);
              return (
                <li key={item.id} className="rise" style={{ "--d": `${100 + i * 50}ms` } as React.CSSProperties}>
                  <div
                    role="button"
                    tabIndex={0}
                    onClick={() => handleOpenReport(item)}
                    onKeyDown={(e) => e.key === "Enter" && handleOpenReport(item)}
                    className="group card relative flex cursor-pointer items-center gap-4 overflow-hidden p-4 pl-5 transition-all duration-300 hover:-translate-y-0.5 hover:border-ink/25 hover:shadow-[0_18px_40px_-24px_rgba(23,32,27,.45)] sm:gap-6 sm:p-5 sm:pl-6"
                  >
                    <span aria-hidden className="absolute left-0 top-0 bottom-0 w-1" style={{ background: tone.color }} />

                    <div className="w-14 flex-shrink-0 text-center sm:w-16">
                      <div className="font-display text-4xl leading-none tabular-nums" style={{ color: tone.color }}>{item.ats_score}</div>
                      <div className="mt-1 font-mono text-[9.5px] uppercase tracking-wider text-slate-400">score</div>
                    </div>

                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-2">
                        <h3 className="truncate font-sans text-[15px] font-semibold text-ink">{item.resume_filename}</h3>
                        <span className="hidden sm:inline-flex font-mono text-[11px] text-slate-400 whitespace-nowrap">{formatDate(item.created_at)}</span>
                      </div>
                      <p className="mt-1 line-clamp-1 text-sm text-slate-500">{item.job_description}</p>
                      <div className="mt-2 flex items-center gap-3 font-mono text-[11px] text-slate-500">
                        <span className="sm:hidden">{formatDate(item.created_at)}</span>
                        <span>{item.matched_keywords?.length ?? 0} matched</span>
                        <span className="text-pen">{item.missing_keywords?.length ?? 0} missing</span>
                      </div>
                    </div>

                    <button
                      onClick={(e) => handleDelete(item.id, e)}
                      disabled={deletingId === item.id}
                      title="Delete this scan"
                      className="relative z-10 rounded-full p-2 text-slate-400 opacity-100 transition-all hover:bg-rose-50 hover:text-pen sm:opacity-0 sm:group-hover:opacity-100 focus:opacity-100"
                    >
                      <Trash2 className="h-4 w-4" />
                      <span className="sr-only">Delete</span>
                    </button>
                    <ArrowRight className="hidden h-4 w-4 flex-shrink-0 text-slate-400 transition-transform group-hover:translate-x-1 group-hover:text-ink sm:block" />
                  </div>
                </li>
              );
            })}
          </ul>
        </div>
      )}
    </div>
  );
};
