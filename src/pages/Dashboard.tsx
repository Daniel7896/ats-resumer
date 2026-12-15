import React, { useState, useRef, useEffect } from "react";
import { useAuth } from "../context/AuthContext";
import { extractText } from "../utils/fileParser";
import { FileText, AlertCircle, ArrowRight, Check } from "lucide-react";
import { PaperStack, ScanDoc } from "../components/ui";
import { supabase } from "../supabaseClient";

interface CreditTransaction {
  id: string;
  delta: number;
  reason: string;
  created_at: string;
}

const CREDIT_REASON_LABELS: Record<string, string> = {
  signup_bonus: "Welcome credits",
  purchase: "Credit pack purchased",
  analysis: "Resume analysis",
  refund: "Refund (analysis failed)",
  migration: "Carried over from old plan",
  adjustment: "Adjustment",
};

interface DashboardProps {
  setCurrentPage: (page: any) => void;
  setAnalysisResult: (result: any) => void;
}

export const Dashboard: React.FC<DashboardProps> = ({ setCurrentPage, setAnalysisResult }) => {
  const { session, user, profile, credits, refreshProfile } = useAuth();
  
  const [file, setFile] = useState<File | null>(null);
  const [jobDescription, setJobDescription] = useState("");
  const [dragActive, setDragActive] = useState(false);
  
  const [loading, setLoading] = useState(false);
  const [loadingStep, setLoadingStep] = useState("");
  const [activity, setActivity] = useState<CreditTransaction[]>([]);

  const loadActivity = async () => {
    if (!user) return;
    const { data, error } = await supabase
      .from("credit_transactions")
      .select("id, delta, reason, created_at")
      .eq("user_id", user.id)
      .order("created_at", { ascending: false })
      .limit(5);
    if (error) {
      console.error("Error loading credit activity:", error);
      return;
    }
    setActivity((data ?? []) as CreditTransaction[]);
  };

  useEffect(() => {
    loadActivity();
  }, [user?.id]);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [loadProgress, setLoadProgress] = useState(0);
  const [tipIndex, setTipIndex] = useState(0);
  const [tipAnimClass, setTipAnimClass] = useState("tip-enter");
  const fileInputRef = useRef<HTMLInputElement>(null);
  const loadStartRef = useRef<number>(0);

  const ATS_TIPS = [
    { icon: "🎯", title: "Keyword Matching Matters", body: "ATS scanners rank resumes by how well they match exact keywords from the job description. Tailor every resume to each role." },
    { icon: "📐", title: "Formatting Counts", body: "Fancy tables, graphics, and text boxes confuse most ATS parsers. Plain sections with clear headings score highest." },
    { icon: "📊", title: "Quantify Achievements", body: "Recruiters spend ~7 seconds on a resume. Numbers like \"Increased revenue by 35%\" grab attention and rank higher." },
    { icon: "🔑", title: "Use the Exact Job Title", body: "Mirror the exact job title from the posting in your resume headline. It's one of the first fields ATS systems index." },
    { icon: "📝", title: "File Format Matters", body: "ATS systems read plain-text PDFs and DOCX files best. Avoid image-based PDFs created from scans or screenshots." },
    { icon: "💼", title: "Skills Section is Critical", body: "Add a dedicated Skills section. Many ATS systems specifically parse this section to pull technical competencies." },
    { icon: "🚀", title: "Soft Skills Need Context", body: "Don't just list \"leadership\" — back it with a quantified example. ATS and human reviewers both reward specific evidence." },
    { icon: "🔄", title: "Tailor for Each Application", body: "Generic resumes score 40–60% lower in ATS rankings. Customising your resume per job can double your callback rate." },
  ];

  const TOTAL_DURATION_S = 70; // estimated max wait in seconds

  useEffect(() => {
    if (!loading) return;
    loadStartRef.current = Date.now();
    setLoadProgress(0);
    setTipIndex(0);
    setTipAnimClass("tip-enter");

    let lastTipSlot = 0;
    const progressInterval = setInterval(() => {
      const elapsed = (Date.now() - loadStartRef.current) / 1000;
      const raw = elapsed / TOTAL_DURATION_S;
      // ease-out so bar slows as it approaches 95%
      const eased = 1 - Math.pow(1 - Math.min(raw, 1), 2.5);
      setLoadProgress(Math.min(eased * 95, 95));

      // advance tip card every 5 seconds
      const currentSlot = Math.floor(elapsed / 5);
      if (currentSlot > lastTipSlot) {
        lastTipSlot = currentSlot;
        // start exit animation, then swap card after 420ms
        setTipAnimClass("tip-exit");
        setTimeout(() => {
          setTipIndex(t => (t + 1) % ATS_TIPS.length);
          setTipAnimClass("tip-enter");
        }, 420);
      }
    }, 250);

    return () => clearInterval(progressInterval);
  }, [loading]);

  const handleDrag = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (e.type === "dragenter" || e.type === "dragover") {
      setDragActive(true);
    } else if (e.type === "dragleave") {
      setDragActive(false);
    }
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setDragActive(false);
    
    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      const droppedFile = e.dataTransfer.files[0];
      validateAndSetFile(droppedFile);
    }
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      validateAndSetFile(e.target.files[0]);
    }
  };

  const validateAndSetFile = (selectedFile: File) => {
    setErrorMsg(null);
    const extension = selectedFile.name.split(".").pop()?.toLowerCase();
    if (extension === "pdf" || extension === "docx" || extension === "txt") {
      setFile(selectedFile);
    } else {
      setErrorMsg("Unsupported file type. Please upload a PDF or DOCX file.");
    }
  };

  const removeFile = () => {
    setFile(null);
    if (fileInputRef.current) {
      fileInputRef.current.value = "";
    }
  };

  const triggerUploadClick = () => {
    fileInputRef.current?.click();
  };

  const handleAnalyze = async () => {
    if (!file || !jobDescription.trim()) return;
    
    setLoading(true);
    setErrorMsg(null);

    try {
      // Step 1: Text extraction
      setLoadingStep("Extracting text from resume...");
      const extractedText = await extractText(file);
      
      if (!extractedText || extractedText.length < 50) {
        throw new Error("This PDF appears to be a scanned image with no selectable text. Please upload a text-based PDF or a DOCX file instead.");
      }

      // Step 2: Call Edge Function
      setLoadingStep("AI analyzing keywords and scoring compatibility...");
      const token = session?.access_token;
      
      const { data: edgeData, error: edgeError } = await supabase.functions.invoke("analyze-resume", {
        body: {
          resume_text: extractedText,
          job_description: jobDescription,
          resume_filename: file.name,
        },
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });

      if (edgeError) {
        // Parse custom JSON errors returned by our Edge Function
        let errMsg = "Failed to run analysis.";
        try {
          const bodyJson = await edgeError.context.json();
          if (bodyJson.error || bodyJson.message) {
            errMsg = bodyJson.error || bodyJson.message;
          }
        } catch (_) {}
        throw new Error(errMsg);
      }

      if (!edgeData) {
        throw new Error("No data returned from AI analyzer.");
      }

      // Step 3: Complete and navigate
      setLoadingStep("Formatting rewritten resume...");
      setAnalysisResult({
        ...edgeData,
        resume_filename: file.name,
      });

      // Refresh the credit balance and activity list
      await refreshProfile();
      await loadActivity();
      
      setCurrentPage("results");
    } catch (err: any) {
      console.error("Analysis failed:", err);
      setErrorMsg(err.message || "An unexpected error occurred during resume analysis.");
    } finally {
      setLoading(false);
      setLoadingStep("");
    }
  };

  const isLimitReached = credits !== null && credits <= 0;

  const firstName = (profile?.full_name || user?.user_metadata?.full_name || "").trim().split(/\s+/)[0];
  const jdLength = jobDescription.trim().length;
  const jdQuality = jdLength === 0 ? null : jdLength < 250 ? "short" : "good";
  const ready = !!file && jdLength > 0 && !isLimitReached;

  // ─── Analysing screen ──────────────────────────────────────────────────────
  if (loading) {
    const steps = [
      { label: "Reading your resume",           done: loadProgress > 12 },
      { label: "Finding sections and skills",   done: loadProgress > 30 },
      { label: "Comparing with the job post",   done: loadProgress > 55 },
      { label: "Scoring the match",             done: loadProgress > 75 },
      { label: "Rewriting your bullets",        done: loadProgress > 90 },
    ];
    const currentTip = ATS_TIPS[tipIndex];

    return (
      <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6 lg:px-8 lg:py-16">
        <div className="grid grid-cols-1 items-center gap-12 lg:grid-cols-2">
          <div className="order-2 lg:order-1 flex justify-center">
            <ScanDoc filename={file?.name ?? "resume.pdf"} periodMs={5200} showScore={false} abstract />
          </div>

          <div className="order-1 lg:order-2 space-y-8" aria-live="polite">
            <div>
              <p className="eyebrow flex items-center gap-2">
                <span className="live-dot h-1.5 w-1.5 rounded-full bg-teal-500" /> Scanning
              </p>
              <h2 className="mt-3 text-4xl sm:text-5xl leading-[1.05]">
                Reading it the way <em>an ATS would.</em>
              </h2>
              <p className="mt-3 text-slate-500">This usually takes under a minute. Keep this tab open.</p>
            </div>

            <div>
              <div className="flex justify-between font-mono text-xs text-slate-500">
                <span>{loadingStep || "Working"}</span>
                <span className="tabular-nums">{Math.round(loadProgress)}%</span>
              </div>
              <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-paper-deep">
                <div className="h-full rounded-full bg-ink transition-[width] duration-700 ease-out" style={{ width: `${loadProgress}%` }} />
              </div>
            </div>

            <ol className="space-y-3">
              {steps.map((step, i) => {
                const isActive = !step.done && (i === 0 || steps[i - 1].done);
                return (
                  <li key={i} className="flex items-center gap-3">
                    <span
                      className={`flex h-6 w-6 flex-shrink-0 items-center justify-center rounded-full text-[11px] font-mono transition-all duration-500 ${
                        step.done ? "bg-marker text-ink" : isActive ? "border border-ink text-ink" : "border border-ink/15 text-slate-400"
                      }`}
                    >
                      {step.done ? <Check className="h-3.5 w-3.5" strokeWidth={3} /> : i + 1}
                    </span>
                    <span className={`text-[15px] transition-colors ${step.done ? "text-slate-500" : isActive ? "text-ink font-medium caret" : "text-slate-400"}`}>
                      {step.label}
                    </span>
                  </li>
                );
              })}
            </ol>

            <div key={tipIndex} className={`${tipAnimClass} rounded-2xl border border-ink/10 bg-sheet p-5`}>
              <div className="flex items-center justify-between">
                <span className="eyebrow">While you wait · tip {tipIndex + 1} of {ATS_TIPS.length}</span>
              </div>
              <p className="mt-2 font-display text-xl text-ink">{currentTip.title}</p>
              <p className="mt-1 text-sm leading-relaxed text-slate-600">{currentTip.body}</p>
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6 lg:px-8 lg:py-12">
      {/* Header */}
      <div className="mb-10 rise">
        <p className="eyebrow">New scan</p>
        <h1 className="mt-3 text-4xl sm:text-5xl leading-[1.05]">
          {firstName ? <>Let's tailor this one, <em className="capitalize">{firstName}.</em></> : <>Let's tailor this <em>one.</em></>}
        </h1>
        <p className="mt-3 max-w-xl text-slate-600">
          Add your resume and the job you're applying for. We'll show what matches, what's missing, and a rewrite.
        </p>
      </div>

      {isLimitReached && (
        <div className="rise mb-8 flex flex-col md:flex-row md:items-center justify-between gap-4 rounded-2xl border border-pen/25 bg-rose-50 p-5">
          <div className="flex items-start gap-3">
            <AlertCircle className="h-5 w-5 text-pen flex-shrink-0 mt-0.5" />
            <div>
              <h4 className="font-sans font-semibold text-rose-800">You're out of credits</h4>
              <p className="text-sm text-rose-700/90 mt-0.5">Each scan uses one credit. Packs start small and credits never expire.</p>
            </div>
          </div>
          <button onClick={() => setCurrentPage("pricing")} className="btn btn-ink !py-2.5 shrink-0">
            Get credits <ArrowRight className="btn-arrow h-4 w-4" />
          </button>
        </div>
      )}

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-5 lg:gap-8">
        {/* Inputs */}
        <div className="lg:col-span-3 space-y-6">
          <section className="card p-6 sm:p-7 rise" style={{ "--d": "60ms" } as React.CSSProperties}>
            <StepHeading n={1} title="Your resume" done={!!file} />

            {!file ? (
              <div
                onDragEnter={handleDrag}
                onDragOver={handleDrag}
                onDragLeave={handleDrag}
                onDrop={handleDrop}
                onClick={triggerUploadClick}
                onKeyDown={(e) => (e.key === "Enter" || e.key === " ") && triggerUploadClick()}
                role="button"
                tabIndex={0}
                className={`group mt-5 flex cursor-pointer flex-col items-center justify-center rounded-2xl border-2 border-dashed px-6 py-10 text-center transition-all duration-300 ${
                  dragActive ? "border-ink bg-marker-soft scale-[1.01]" : "border-ink/15 bg-paper/60 hover:border-ink/35 hover:bg-paper"
                }`}
              >
                <input type="file" ref={fileInputRef} onChange={handleFileChange} accept=".pdf,.docx,.txt" className="hidden" />
                <PaperStack className={`h-20 w-20 transition-transform duration-500 ${dragActive ? "-translate-y-2 rotate-3" : "group-hover:-translate-y-1"}`} />
                <p className="mt-4 font-medium text-ink">{dragActive ? "Drop it here" : "Drop your resume here, or click to browse"}</p>
                <p className="mt-1 font-mono text-xs text-slate-400">PDF · DOCX · TXT · up to 5 MB</p>
              </div>
            ) : (
              <div className="pop mt-5 flex items-center justify-between gap-4 rounded-2xl border border-ink/10 bg-paper/60 p-4">
                <div className="flex items-center gap-3.5 min-w-0">
                  <div className="flex h-11 w-11 flex-shrink-0 items-center justify-center rounded-xl bg-ink text-marker">
                    <FileText className="h-5 w-5" />
                  </div>
                  <div className="min-w-0">
                    <div className="truncate font-medium text-ink">{file.name}</div>
                    <div className="mt-0.5 font-mono text-xs text-slate-500">{(file.size / 1024).toFixed(1)} KB · ready</div>
                  </div>
                </div>
                <button onClick={removeFile} className="flex-shrink-0 rounded-full px-3 py-1.5 text-sm text-slate-500 hover:bg-ink/5 hover:text-ink transition-colors">
                  Replace
                </button>
              </div>
            )}
          </section>

          <section className="card p-6 sm:p-7 rise" style={{ "--d": "120ms" } as React.CSSProperties}>
            <StepHeading n={2} title="The job post" done={jdLength > 0} />
            <textarea
              value={jobDescription}
              onChange={(e) => setJobDescription(e.target.value)}
              placeholder={"Paste the full job description here.\n\nTip: include the skills, tools and responsibilities sections. More detail means a sharper match."}
              rows={9}
              className="field mt-5 block resize-y p-4 leading-relaxed"
            />
            <div className="mt-2 flex items-center justify-between px-1 text-xs">
              <span className={jdQuality === "short" ? "text-amber-700" : jdQuality === "good" ? "text-teal-700" : "text-slate-400"}>
                {jdQuality === "short" ? "A bit short. Paste the whole post if you can." : jdQuality === "good" ? "Good amount of detail." : "The more you paste, the better the match."}
              </span>
              <span className="font-mono text-slate-400 tabular-nums">{jobDescription.length.toLocaleString()} chars</span>
            </div>
          </section>
        </div>

        {/* Side panel */}
        <aside className="lg:col-span-2 space-y-6 lg:sticky lg:top-24 self-start">
          <section className="rise rounded-2xl bg-ink p-6 text-paper shadow-[0_24px_48px_-28px_rgba(23,32,27,.8)]" style={{ "--d": "180ms" } as React.CSSProperties}>
            <div className="flex items-start justify-between">
              <p className="eyebrow !text-paper/50">Credits</p>
              <button onClick={() => setCurrentPage("pricing")} className="text-sm text-marker hover:underline underline-offset-4">
                Get more
              </button>
            </div>
            <div className="mt-3 flex items-baseline gap-2">
              <span className="font-display text-6xl leading-none tabular-nums">{credits ?? "–"}</span>
              <span className="text-paper/60">{credits === 1 ? "scan left" : "scans left"}</span>
            </div>
            <p className="mt-3 text-sm text-paper/55">One scan uses one credit. Failed scans are refunded. Credits never expire.</p>

            {activity.length > 0 && (
              <ul className="mt-5 space-y-2 border-t border-paper/10 pt-4">
                {activity.map((t) => (
                  <li key={t.id} className="flex items-center justify-between text-sm">
                    <span className="truncate pr-3 text-paper/70">
                      {CREDIT_REASON_LABELS[t.reason] ?? t.reason}
                      <span className="text-paper/35">
                        {" · "}
                        {new Date(t.created_at).toLocaleDateString(undefined, { day: "numeric", month: "short" })}
                      </span>
                    </span>
                    <span className={`font-mono tabular-nums ${t.delta > 0 ? "text-marker" : "text-paper/60"}`}>
                      {t.delta > 0 ? `+${t.delta}` : t.delta}
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </section>

          <section className="card p-6 rise" style={{ "--d": "240ms" } as React.CSSProperties}>
            <ul className="space-y-2.5 text-sm">
              <ReadyItem ok={!!file}>Resume added</ReadyItem>
              <ReadyItem ok={jdLength > 0}>Job post pasted</ReadyItem>
              <ReadyItem ok={!isLimitReached && credits !== null}>A credit to spend</ReadyItem>
            </ul>

            {errorMsg && (
              <div className="mt-5 flex items-start gap-2.5 rounded-xl border border-pen/25 bg-rose-50 p-3.5 text-sm text-rose-800">
                <AlertCircle className="h-4 w-4 text-pen flex-shrink-0 mt-0.5" />
                <span>{errorMsg}</span>
              </div>
            )}

            <button onClick={handleAnalyze} disabled={!ready} className={`btn w-full mt-6 !py-4 !text-base ${ready ? "btn-marker" : "btn-line"}`}>
              Scan my resume
              <ArrowRight className="btn-arrow h-4 w-4" />
            </button>
            <p className="mt-2.5 text-center font-mono text-[11px] text-slate-400">Uses 1 credit</p>
          </section>
        </aside>
      </div>
    </div>
  );
};

const StepHeading: React.FC<{ n: number; title: string; done: boolean }> = ({ n, title, done }) => (
  <div className="flex items-center gap-3">
    <span className={`flex h-7 w-7 items-center justify-center rounded-full font-mono text-xs transition-colors duration-300 ${done ? "bg-marker text-ink" : "border border-ink/20 text-slate-500"}`}>
      {done ? <Check className="h-3.5 w-3.5" strokeWidth={3} /> : n}
    </span>
    <h2 className="text-2xl">{title}</h2>
  </div>
);

const ReadyItem: React.FC<{ ok: boolean; children: React.ReactNode }> = ({ ok, children }) => (
  <li className={`flex items-center gap-2.5 transition-colors ${ok ? "text-ink" : "text-slate-400"}`}>
    <span className={`flex h-4.5 w-4.5 items-center justify-center rounded-full transition-all duration-300 ${ok ? "bg-teal-600 text-paper scale-100" : "border border-ink/20 scale-90"}`}>
      {ok && <Check className="h-3 w-3" strokeWidth={3} />}
    </span>
    {children}
  </li>
);
