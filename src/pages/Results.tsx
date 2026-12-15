import React, { useState } from "react";
import { ArrowLeft, Check, Copy, Printer, FileDown, FileText, PenLine, Eye, Loader2 } from "lucide-react";
import { normalizeResume, renderMarkdown, escapeHtml } from "../utils/resumeMarkdown";
import { ScoreDial, scoreTone } from "../components/ui";
import { downloadDocx, downloadPdf } from "../utils/resumeExport";

interface AnalysisResult {
  ats_score: number;
  matched_keywords: string[];
  missing_keywords: string[];
  section_feedback: {
    summary: string;
    experience: string;
    skills: string;
  };
  rewritten_resume: string;
  resume_filename: string;
}

interface ResultsProps {
  result: AnalysisResult | null;
  setCurrentPage: (page: any) => void;
}

const VERDICT: Record<string, string> = {
  "Strong match": "This resume should clear most ATS filters for this role.",
  "Good, with gaps": "Close. Add the missing keywords you genuinely have and you'll likely clear the filter.",
  "Needs tailoring": "The ATS may rank this low. Work in the missing skills and use the rewrite below.",
  "Likely filtered out": "This version probably won't reach a recruiter. Start from the rewrite below.",
};

export const Results: React.FC<ResultsProps> = ({ result, setCurrentPage }) => {
  if (!result) {
    return (
      <div className="mx-auto max-w-md px-4 py-24 text-center">
        <h2 className="text-3xl">No report open</h2>
        <p className="mt-2 text-slate-500">Run a scan, or open an old one from your history.</p>
        <button onClick={() => setCurrentPage("dashboard")} className="btn btn-ink mt-6">Start a scan</button>
      </div>
    );
  }

  return <ResultsView result={result} setCurrentPage={setCurrentPage} />;
};

const ResultsView: React.FC<{ result: AnalysisResult; setCurrentPage: ResultsProps["setCurrentPage"] }> = ({ result, setCurrentPage }) => {

  const [activeTab, setActiveTab] = useState<"edit" | "preview">("preview");
  const [editedResume, setEditedResume] = useState(() => normalizeResume(result.rewritten_resume));
  const [copied, setCopied] = useState(false);

  const baseName = (result.resume_filename || "resume").replace(/\.[^.]+$/, "");

  const handleCopy = () => {
    navigator.clipboard.writeText(editedResume).then(
      () => {
        setCopied(true);
        setTimeout(() => setCopied(false), 2000);
      },
      (err) => console.error("Clipboard write failed:", err),
    );
  };

  const [exporting, setExporting] = useState<null | "docx" | "pdf">(null);
  const [exportError, setExportError] = useState<string | null>(null);

  const runExport = async (kind: "docx" | "pdf") => {
    setExporting(kind);
    setExportError(null);
    try {
      if (kind === "docx") await downloadDocx(editedResume, baseName);
      else await downloadPdf(editedResume, baseName);
    } catch (err) {
      console.error("Export failed:", err);
      setExportError("Couldn't create the file. Try again, or use Print to save as PDF.");
    } finally {
      setExporting(null);
    }
  };

  const handlePrint = () => {
    const w = window.open("", "_blank");
    if (!w) return;
    w.document.write(`<!DOCTYPE html><html><head>
      <meta charset="utf-8">
      <title>${escapeHtml(baseName)}_tailored</title>
      <style>
        *{box-sizing:border-box;margin:0;padding:0}
        body{font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',sans-serif;color:#1e293b;padding:40px;max-width:800px;margin:0 auto;font-size:12px;line-height:1.6}
        h1{font-size:22px;font-weight:800;border-bottom:1px solid #17201B;padding-bottom:6px;margin:0 0 16px}
        h2{font-size:14px;font-weight:700;text-transform:uppercase;letter-spacing:.08em;border-bottom:1px solid #e2e8f0;padding-bottom:4px;margin:20px 0 10px;color:#215F42}
        h3{font-size:12px;font-weight:700;margin:12px 0 4px}
        p{margin-bottom:6px}
        ul{margin:4px 0 10px 18px}
        li{margin-bottom:3px}
        strong{font-weight:700}
        @media print{body{padding:24px}}
      </style>
    </head><body>
      ${renderMarkdown(editedResume)}
      <script>window.onload=function(){window.print()}<\/script>
    </body></html>`);
    w.document.close();
  };

  const matchPct = result.matched_keywords.length > 0
    ? Math.round((result.matched_keywords.length / (result.matched_keywords.length + result.missing_keywords.length)) * 100)
    : 0;

  const tone = scoreTone(result.ats_score);
  const feedback = [
    { k: "Summary", v: result.section_feedback.summary },
    { k: "Experience", v: result.section_feedback.experience },
    { k: "Skills & structure", v: result.section_feedback.skills },
  ];

  return (
    <>
      <style>{`
        .resume-preview{font-family:var(--font-sans)}
        .resume-preview .resume-h1{font-family:var(--font-display);font-size:2.1rem;line-height:1.1;color:#17201B;border-bottom:1px solid #17201B;padding-bottom:10px;margin:0 0 14px}
        .resume-preview .resume-h2{font-family:var(--font-mono);font-size:.7rem;font-weight:500;text-transform:uppercase;letter-spacing:.18em;color:#215F42;border-bottom:1px solid #E1DACA;padding-bottom:5px;margin:22px 0 10px}
        .resume-preview .resume-h3{font-family:var(--font-sans);letter-spacing:0;font-size:.875rem;font-weight:600;color:#17201B;margin:12px 0 4px}
        .resume-preview .resume-p{font-size:.875rem;color:#3B3A33;line-height:1.65;margin-bottom:6px}
        .resume-preview .resume-ul{margin:4px 0 8px 18px;list-style:disc}
        .resume-preview .resume-li{font-size:.875rem;color:#3B3A33;line-height:1.6;margin-bottom:4px}
        .resume-preview .resume-li::marker{color:#94A35A}
        .resume-preview strong{font-weight:600;color:#17201B}
        .resume-preview em{font-style:italic;color:#514E45}
      `}</style>

      <div className="mx-auto max-w-7xl px-4 py-6 sm:px-6 lg:px-8 lg:py-10">
        <button
          onClick={() => setCurrentPage("dashboard")}
          className="group mb-8 inline-flex items-center gap-2 text-sm text-slate-500 hover:text-ink transition-colors"
        >
          <ArrowLeft className="h-4 w-4 transition-transform group-hover:-translate-x-0.5" />
          New scan
        </button>

        {/* Verdict header */}
        <header className="rise mb-10 grid grid-cols-1 items-center gap-8 md:grid-cols-[auto_1fr]">
          <ScoreDial score={result.ats_score} size={168} stroke={9} />
          <div>
            <p className="eyebrow truncate">Report · {result.resume_filename}</p>
            <h1 className="mt-2 text-4xl sm:text-5xl leading-[1.05]">
              <span style={{ color: tone.color }}>{tone.label}.</span>
            </h1>
            <p className="mt-3 max-w-2xl text-slate-600">{VERDICT[tone.label]}</p>
            <div className="mt-5 flex flex-wrap items-center gap-x-6 gap-y-2 font-mono text-xs text-slate-500">
              <span><span className="text-ink text-sm tabular-nums">{result.matched_keywords.length}</span> keywords matched</span>
              <span><span className="text-pen text-sm tabular-nums">{result.missing_keywords.length}</span> missing</span>
              <span className="flex items-center gap-2">
                <span className="inline-block h-1.5 w-24 overflow-hidden rounded-full bg-paper-deep align-middle">
                  <span className="block h-full rounded-full bg-teal-500 transition-[width] duration-1000" style={{ width: `${matchPct}%` }} />
                </span>
                <span className="tabular-nums">{matchPct}% coverage</span>
              </span>
            </div>
          </div>
        </header>

        <div className="grid grid-cols-1 gap-6 xl:grid-cols-12">
          {/* Left: keywords + feedback */}
          <div className="xl:col-span-5 space-y-6">
            <section className="card p-6 rise" style={{ "--d": "100ms" } as React.CSSProperties}>
              <h2 className="text-2xl">Keywords</h2>
              <p className="eyebrow mt-4">Found in your resume</p>
              <div className="mt-2.5 flex flex-wrap gap-1.5">
                {result.matched_keywords.length > 0 ? (
                  result.matched_keywords.map((kw, i) => (
                    <span key={i} className="chip chip-match pop" style={{ "--d": `${200 + i * 40}ms` } as React.CSSProperties}>{kw}</span>
                  ))
                ) : (
                  <span className="text-sm text-slate-400">No exact matches yet.</span>
                )}
              </div>
              <p className="eyebrow mt-6">Missing. Add only if true for you</p>
              <div className="mt-2.5 flex flex-wrap gap-1.5">
                {result.missing_keywords.length > 0 ? (
                  result.missing_keywords.map((kw, i) => (
                    <span key={i} className="chip chip-miss pop" style={{ "--d": `${400 + i * 40}ms` } as React.CSSProperties}>+ {kw}</span>
                  ))
                ) : (
                  <span className="text-sm text-teal-700">Nothing important is missing.</span>
                )}
              </div>
            </section>

            <section className="card p-6 rise" style={{ "--d": "180ms" } as React.CSSProperties}>
              <h2 className="text-2xl">Notes on each section</h2>
              <dl className="mt-4 divide-y divide-ink/10">
                {feedback.map((f) => (
                  <div key={f.k} className="py-4 first:pt-1 last:pb-0">
                    <dt className="eyebrow">{f.k}</dt>
                    <dd className="mt-1.5 text-[14.5px] leading-relaxed text-slate-700">{f.v}</dd>
                  </div>
                ))}
              </dl>
            </section>

            <p className="rounded-xl border border-dashed border-ink/20 px-4 py-3 text-sm text-slate-600">
              <strong className="font-semibold text-ink">Tip:</strong> download Word if you want to adjust the layout, or PDF to
              upload straight away. Both are plain, single-column text that ATS software reads easily.
            </p>
          </div>

          {/* Right: rewritten resume */}
          <div className="xl:col-span-7 rise" style={{ "--d": "240ms" } as React.CSSProperties}>
            <div className="card overflow-hidden flex flex-col xl:sticky xl:top-24" style={{ minHeight: "min(80vh, 900px)" }}>
              <div className="flex flex-col gap-3 border-b border-ink/10 px-4 py-3 sm:flex-row sm:items-center sm:justify-between sm:px-5">
                <div className="flex items-center gap-3">
                  <h2 className="text-xl">Rewritten resume</h2>
                  <div className="flex rounded-full bg-paper-deep p-0.5" role="tablist">
                    {([["preview", "Preview", Eye], ["edit", "Edit", PenLine]] as const).map(([id, label, Icon]) => (
                      <button
                        key={id}
                        role="tab"
                        aria-selected={activeTab === id}
                        onClick={() => setActiveTab(id)}
                        className={`flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-medium transition-all ${
                          activeTab === id ? "bg-sheet text-ink shadow-sm" : "text-slate-500 hover:text-ink"
                        }`}
                      >
                        <Icon className="h-3.5 w-3.5" />
                        {label}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="flex items-center gap-1.5">
                  <button onClick={handleCopy} title="Copy to clipboard" className="btn btn-line !px-3 !py-1.5 !text-xs">
                    {copied ? <Check className="h-3.5 w-3.5 text-teal-600" /> : <Copy className="h-3.5 w-3.5" />}
                    {copied ? "Copied" : "Copy"}
                  </button>
                  <button onClick={handlePrint} title="Print" aria-label="Print" className="btn btn-line !px-2.5 !py-1.5 !text-xs">
                    <Printer className="h-3.5 w-3.5" />
                  </button>
                  <button
                    onClick={() => runExport("docx")}
                    disabled={exporting !== null}
                    title="Download as a Word document (.docx)"
                    className="btn btn-line !px-3 !py-1.5 !text-xs"
                  >
                    {exporting === "docx" ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <FileText className="h-3.5 w-3.5" />}
                    Word
                  </button>
                  <button
                    onClick={() => runExport("pdf")}
                    disabled={exporting !== null}
                    title="Download as a PDF"
                    className="btn btn-ink !px-3.5 !py-1.5 !text-xs"
                  >
                    {exporting === "pdf" ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <FileDown className="h-3.5 w-3.5" />}
                    PDF
                  </button>
                </div>
              </div>
              {exportError && (
                <p role="alert" className="border-b border-rose-200 bg-rose-50 px-5 py-2 text-xs text-rose-700">{exportError}</p>
              )}

              <div className="flex-1 overflow-hidden bg-[#FFFEFB]">
                {activeTab === "edit" ? (
                  <textarea
                    value={editedResume}
                    onChange={(e) => setEditedResume(e.target.value)}
                    aria-label="Edit resume source"
                    className="h-full w-full resize-none border-0 bg-paper/40 p-6 font-mono text-[13px] leading-relaxed text-ink focus:outline-none"
                    style={{ minHeight: "min(72vh, 820px)" }}
                  />
                ) : (
                  <div
                    className="resume-preview h-full w-full overflow-y-auto px-7 py-8 sm:px-10"
                    style={{ minHeight: "min(72vh, 820px)" }}
                    dangerouslySetInnerHTML={{ __html: renderMarkdown(editedResume) }}
                  />
                )}
              </div>
            </div>
          </div>
        </div>
      </div>
    </>
  );
};
