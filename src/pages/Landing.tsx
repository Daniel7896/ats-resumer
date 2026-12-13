import React from "react";
import { useAuth } from "../context/AuthContext";
import { FileText, Cpu, ArrowRight, ShieldAlert, Sparkles, Check, AlertCircle } from "lucide-react";

interface LandingProps {
  setCurrentPage: (page: any) => void;
}

export const Landing: React.FC<LandingProps> = ({ setCurrentPage }) => {
  const { user } = useAuth();

  const handleCTA = () => {
    if (user) {
      setCurrentPage("dashboard");
    } else {
      setCurrentPage("auth");
    }
  };

  // Circular Score track variables (matches Results.tsx styling, but static for Hero preview)
  const r = 36;
  const circ = 2 * Math.PI * r;
  const targetScore = 88;
  const offset = circ - (targetScore / 100) * circ;

  return (
    <div className="flex flex-col min-h-screen bg-[#F7F5F0] text-[#3D4A47] font-sans relative overflow-hidden">
      
      {/* ─── WATERMARK BACKGROUND (Signature Motif) ─── */}
      <div className="absolute top-1/4 left-[-100px] w-[500px] h-[500px] pointer-events-none opacity-[0.03] select-none z-0">
        <svg viewBox="0 0 100 100" className="w-full h-full text-[#1A7A6E] stroke-current fill-none">
          <circle cx="50" cy="50" r="45" strokeWidth="1" strokeDasharray="30 15" />
        </svg>
      </div>
      <div className="absolute top-2/3 right-[-150px] w-[600px] h-[600px] pointer-events-none opacity-[0.02] select-none z-0">
        <svg viewBox="0 0 100 100" className="w-full h-full text-[#1A7A6E] stroke-current fill-none">
          <circle cx="50" cy="50" r="48" strokeWidth="0.5" />
        </svg>
      </div>

      {/* Hero Section */}
      <section className="relative pt-12 pb-16 sm:pt-20 sm:pb-24 z-10">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          
          {/* Top Announcement */}
          <div className="flex justify-center mb-8">
            <div className="inline-flex items-center space-x-2 rounded-none border border-[#1A7A6E]/30 bg-[#1A7A6E]/5 px-3 py-1 text-xs font-mono tracking-wider text-[#1A7A6E] uppercase">
              <Sparkles className="h-3.5 w-3.5 text-[#1A7A6E]" />
              <span>Calibrated for Indian Fresher & Tech Roles</span>
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 lg:gap-16 items-center">
            
            {/* Left Side: Headline & Copy */}
            <div className="lg:col-span-5 text-left space-y-6">
              <h1 className="font-display text-4xl sm:text-5xl lg:text-6xl font-normal leading-[1.1] text-[#0B2E33] tracking-tight">
                Every resume gets scored before a human sees it.
              </h1>
              
              <p className="text-base sm:text-lg leading-relaxed text-[#3D4A47]">
                Upload your resume and target job description. Identify critical keyword gaps, view precise system metrics, and export a calibrated, rewritten version designed to match recruitment databases.
              </p>

              {/* CTAs */}
              <div className="pt-2 flex flex-row items-center gap-4">
                <button
                  onClick={handleCTA}
                  className="inline-flex items-center justify-center rounded-none bg-[#1A7A6E] px-6 py-3.5 text-sm font-semibold text-[#F7F5F0] hover:bg-[#156157] transition-colors tracking-wide font-mono"
                >
                  GET STARTED FREE
                  <ArrowRight className="ml-2 h-4 w-4" />
                </button>
                
                <button
                  onClick={() => setCurrentPage("pricing")}
                  className="inline-flex items-center justify-center rounded-none border border-[#0B2E33]/30 bg-transparent px-6 py-3.5 text-sm font-semibold text-[#0B2E33] hover:bg-[#0B2E33]/5 transition-colors tracking-wide font-mono"
                >
                  VIEW PRICING
                </button>
              </div>
            </div>

            {/* Right Side: Before/After Split Layout (Visual Priority) */}
            <div className="lg:col-span-7 grid grid-cols-1 sm:grid-cols-2 gap-6 relative">
              
              {/* Card 1: Before (Failed / Flawed Document) */}
              <div className="bg-[#FBFBFA] border border-[#C8590D]/30 shadow-[4px_4px_0px_rgba(200,89,13,0.08)] p-5 relative overflow-hidden flex flex-col justify-between h-[360px]">
                
                {/* Status indicator */}
                <div className="flex items-center justify-between border-b border-slate-200/60 pb-3 mb-4">
                  <span className="font-mono text-[10px] tracking-wider text-[#C8590D] uppercase font-bold flex items-center gap-1">
                    <AlertCircle className="h-3 w-3" /> UNREADABLE (42%)
                  </span>
                  <span className="text-[10px] font-mono text-slate-400">ORIGINAL.PDF</span>
                </div>

                {/* Excerpt with annotations */}
                <div className="space-y-4 flex-1">
                  <div className="border-l border-slate-200 pl-3 py-1">
                    <h4 className="font-display text-base font-bold text-[#0B2E33]">Amit Sharma</h4>
                    <p className="text-[10px] font-mono text-slate-400 mt-0.5">Software Engineer Aspirant</p>
                  </div>

                  <div className="space-y-3 font-serif text-xs text-slate-500 leading-normal">
                    <div className="relative group">
                      <span className="line-through decoration-[#C8590D] decoration-2 text-slate-400">
                        Responsible for building web pages using JavaScript and HTML.
                      </span>
                      <div className="text-[9px] font-mono text-[#C8590D] bg-[#C8590D]/5 border border-[#C8590D]/20 px-2 py-0.5 mt-1 inline-block">
                        ⚠️ Weak passive verb. Missing React & TypeScript tags.
                      </div>
                    </div>

                    <div className="relative group">
                      <span className="line-through decoration-[#C8590D] decoration-2 text-slate-400">
                        Helped team with APIs and database queries in college project.
                      </span>
                      <div className="text-[9px] font-mono text-[#C8590D] bg-[#C8590D]/5 border border-[#C8590D]/20 px-2 py-0.5 mt-1 inline-block">
                        ⚠️ Vague. Lacks metrics. Add REST APIs or PostgreSQL.
                      </div>
                    </div>
                  </div>
                </div>

                <div className="text-[10px] font-mono text-slate-400 border-t border-slate-200/60 pt-3">
                  Score below 50% fails baseline filter.
                </div>
              </div>

              {/* Card 2: After (Corrected / Parsed Document) */}
              <div className="bg-[#FBFBFA] border border-[#1A7A6E]/30 shadow-[4px_4px_0px_rgba(26,122,110,0.08)] p-5 relative overflow-hidden flex flex-col justify-between h-[360px]">
                
                {/* Status indicator */}
                <div className="flex items-center justify-between border-b border-slate-200/60 pb-3 mb-4">
                  <span className="font-mono text-[10px] tracking-wider text-[#1A7A6E] uppercase font-bold flex items-center gap-1">
                    <Check className="h-3 w-3" /> MATCH FOUND (88%)
                  </span>
                  <span className="text-[10px] font-mono text-slate-400">REWRITTEN.MD</span>
                </div>

                {/* Score & Excerpt */}
                <div className="space-y-4 flex-1">
                  
                  {/* Miniature Score Gauge */}
                  <div className="flex items-center gap-4 bg-[#1A7A6E]/5 border border-[#1A7A6E]/15 p-2.5">
                    <div className="relative w-12 h-12 flex-shrink-0">
                      <svg className="w-full h-full -rotate-90" viewBox="0 0 100 100">
                        <circle cx="50" cy="50" r={r} fill="none" stroke="#e2e8f0" strokeWidth="8" />
                        <circle
                          cx="50" cy="50" r={r} fill="none"
                          stroke="#1A7A6E" strokeWidth="8" strokeDasharray={circ} strokeDashoffset={offset}
                        />
                      </svg>
                      <div className="absolute inset-0 flex items-center justify-center font-mono text-xs font-bold text-[#0B2E33]">
                        88%
                      </div>
                    </div>
                    <div>
                      <div className="text-[10px] font-mono font-bold text-[#0B2E33] uppercase">ATS COMPATIBLE</div>
                      <div className="text-[9px] text-[#3D4A47] mt-0.5">Matched key skills successfully.</div>
                    </div>
                  </div>

                  <div className="space-y-3 font-serif text-xs text-[#3D4A47] leading-normal">
                    <div>
                      <span className="font-sans font-semibold text-[#1A7A6E]">• </span>
                      <span>
                        <strong>Architected</strong> responsive user interfaces using <strong>React</strong> and <strong>TypeScript</strong>, improving load speeds.
                      </span>
                    </div>

                    <div>
                      <span className="font-sans font-semibold text-[#1A7A6E]">• </span>
                      <span>
                        <strong>Engineered</strong> high-throughput <strong>REST APIs</strong> and database schemas in a collaborative project ecosystem.
                      </span>
                    </div>
                  </div>
                </div>

                {/* monospaced keyword tags */}
                <div className="flex flex-wrap gap-1 border-t border-slate-200/60 pt-3">
                  <span className="font-mono text-[9px] bg-[#1A7A6E]/10 text-[#1A7A6E] border border-[#1A7A6E]/20 px-1.5 py-0.2">React</span>
                  <span className="font-mono text-[9px] bg-[#1A7A6E]/10 text-[#1A7A6E] border border-[#1A7A6E]/20 px-1.5 py-0.2">TypeScript</span>
                  <span className="font-mono text-[9px] bg-[#1A7A6E]/10 text-[#1A7A6E] border border-[#1A7A6E]/20 px-1.5 py-0.2">REST APIs</span>
                </div>
              </div>

            </div>

          </div>
        </div>
      </section>

      {/* Features Grid Section */}
      <section className="bg-[#F2EFE9] border-y border-[#0B2E33]/10 py-16 sm:py-20 z-10">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          
          <div className="text-center max-w-3xl mx-auto space-y-4">
            <h2 className="text-3xl font-display font-normal text-[#0B2E33] tracking-tight">
              Calibrated metrics to guide your application
            </h2>
            <p className="text-base text-[#3D4A47] max-w-2xl mx-auto">
              Modern resume screens reject files with unformatted tables, missing skill tokens, or vague descriptions. Our system exposes exactly what needs formatting.
            </p>
          </div>

          <div className="mx-auto mt-12 max-w-5xl grid grid-cols-1 md:grid-cols-3 gap-8">
            
            {/* Feature 1 */}
            <div className="bg-[#F7F5F0] border border-[#0B2E33]/15 p-8 relative flex flex-col justify-between">
              <div>
                <div className="flex h-10 w-10 items-center justify-center border border-[#1A7A6E]/20 bg-[#1A7A6E]/5 text-[#1A7A6E] mb-6">
                  <FileText className="h-5 w-5" />
                </div>
                <h3 className="text-lg font-display font-bold text-[#0B2E33] mb-3">ATS Compatibility Score</h3>
                <p className="text-xs leading-relaxed text-[#3D4A47]">
                  Receive an immediate quantitative calculation matching your profile against the target description. No vague estimates — only logical keyword ratio scoring.
                </p>
              </div>
            </div>

            {/* Feature 2 */}
            <div className="bg-[#F7F5F0] border border-[#0B2E33]/15 p-8 relative flex flex-col justify-between">
              <div>
                <div className="flex h-10 w-10 items-center justify-center border border-[#1A7A6E]/20 bg-[#1A7A6E]/5 text-[#1A7A6E] mb-6">
                  <ShieldAlert className="h-5 w-5" />
                </div>
                <h3 className="text-lg font-display font-bold text-[#0B2E33] mb-3">Keyword Gap Mapping</h3>
                <p className="text-xs leading-relaxed text-[#3D4A47]">
                  Cross-reference required skills, tools, and certifications listed in the JD. Missing terms are identified instantly so you can weave them in where truthful.
                </p>
              </div>
            </div>

            {/* Feature 3 */}
            <div className="bg-[#F7F5F0] border border-[#0B2E33]/15 p-8 relative flex flex-col justify-between">
              <div>
                <div className="flex h-10 w-10 items-center justify-center border border-[#1A7A6E]/20 bg-[#1A7A6E]/5 text-[#1A7A6E] mb-6">
                  <Cpu className="h-5 w-5" />
                </div>
                <h3 className="text-lg font-display font-bold text-[#0B2E33] mb-3">Targeted AI Bullet Reframing</h3>
                <p className="text-xs leading-relaxed text-[#3D4A47]">
                  Acquire professional alternative phrasing emphasizing strong verbs and metrics. Clean formatting makes bullet points directly scannable for screeners.
                </p>
              </div>
            </div>

          </div>
        </div>
      </section>

      {/* Security & Data Trust Section */}
      <section className="bg-[#F7F5F0] border-b border-[#0B2E33]/10 py-16 sm:py-20 z-10">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="text-center max-w-3xl mx-auto space-y-4 mb-12">
            <div className="inline-flex items-center space-x-2 rounded-none border border-[#1A7A6E]/30 bg-[#1A7A6E]/5 px-3 py-1 text-xs font-mono tracking-wider text-[#1A7A6E] uppercase">
              <ShieldAlert className="h-3.5 w-3.5 text-[#1A7A6E]" />
              <span>Enterprise-Grade Security</span>
            </div>
            <h2 className="text-3xl font-display font-normal text-[#0B2E33] tracking-tight">
              Your data is 100% safe and secure
            </h2>
            <p className="text-base text-[#3D4A47] max-w-2xl mx-auto">
              We prioritize your privacy above all else. Your resume and personal information are strictly isolated and protected from end to end.
            </p>
          </div>

          <div className="mx-auto max-w-5xl grid grid-cols-1 md:grid-cols-2 gap-8">
            {/* Security Card 1 */}
            <div className="bg-[#FBFBFA] border border-[#0B2E33]/15 p-8 relative flex flex-col justify-between">
              <div>
                <h3 className="text-lg font-display font-bold text-[#0B2E33] mb-3">No Data Leakage & Zero AI Training</h3>
                <p className="text-xs leading-relaxed text-[#3D4A47]">
                  Your uploaded resumes are never used to train public LLM models. All analyses are handled in secure, isolated sandboxes and data is strictly associated with your verified account.
                </p>
              </div>
            </div>

            {/* Security Card 2 */}
            <div className="bg-[#FBFBFA] border border-[#0B2E33]/15 p-8 relative flex flex-col justify-between">
              <div>
                <h3 className="text-lg font-display font-bold text-[#0B2E33] mb-3">SQL Injection Prevention & RLS</h3>
                <p className="text-xs leading-relaxed text-[#3D4A47]">
                  Our backend uses Supabase Row-Level Security (RLS) policies. Database queries are fully parameterized, ensuring complete immunity to SQL injection vulnerabilities and strictly preventing cross-user data leakage.
                </p>
              </div>
            </div>

            {/* Security Card 3 */}
            <div className="bg-[#FBFBFA] border border-[#0B2E33]/15 p-8 relative flex flex-col justify-between">
              <div>
                <h3 className="text-lg font-display font-bold text-[#0B2E33] mb-3">Server-Side Credit Checks</h3>
                <p className="text-xs leading-relaxed text-[#3D4A47]">
                  Credit balances are checked and charged atomically in secure server-side Edge Functions, and payments are verified with Razorpay before any credits are added. Failed analyses are refunded automatically.
                </p>
              </div>
            </div>

            {/* Security Card 4 */}
            <div className="bg-[#FBFBFA] border border-[#0B2E33]/15 p-8 relative flex flex-col justify-between">
              <div>
                <h3 className="text-lg font-display font-bold text-[#0B2E33] mb-3">Encrypted API Gateway</h3>
                <p className="text-xs leading-relaxed text-[#3D4A47]">
                  All communications between the React client, Supabase backend, and Gemini AI endpoints are encrypted using standard HTTPS/TLS protocols. Your API keys and credentials are never exposed to the browser.
                </p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 3 Simple Steps */}
      <section className="py-16 sm:py-20 bg-[#F7F5F0] z-10">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 text-center space-y-12">
          
          <h2 className="text-3xl font-display font-normal text-[#0B2E33] tracking-tight">
            The Analysis Process
          </h2>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-12 max-w-4xl mx-auto relative">
            
            {/* Step 1 */}
            <div className="flex flex-col items-center space-y-4">
              <div className="flex h-12 w-12 items-center justify-center rounded-full border border-[#0B2E33]/20 bg-transparent text-[#0B2E33] font-mono text-base font-bold">
                01
              </div>
              <h3 className="text-base font-mono font-bold tracking-tight text-[#0B2E33]">UPLOAD & TARGET</h3>
              <p className="text-xs text-[#3D4A47] max-w-xs leading-relaxed">
                Drag and drop your PDF resume and paste the job description text into the workspace.
              </p>
            </div>

            {/* Step 2 */}
            <div className="flex flex-col items-center space-y-4">
              <div className="flex h-12 w-12 items-center justify-center rounded-full border border-[#0B2E33]/20 bg-transparent text-[#0B2E33] font-mono text-base font-bold">
                02
              </div>
              <h3 className="text-base font-mono font-bold tracking-tight text-[#0B2E33]">CALIBRATE PROFILE</h3>
              <p className="text-xs text-[#3D4A47] max-w-xs leading-relaxed">
                Our edge function matches keyword overlap and validates scores against an AI drift rubric.
              </p>
            </div>

            {/* Step 3 */}
            <div className="flex flex-col items-center space-y-4">
              <div className="flex h-12 w-12 items-center justify-center rounded-full border border-[#0B2E33]/20 bg-transparent text-[#0B2E33] font-mono text-base font-bold">
                03
              </div>
              <h3 className="text-base font-mono font-bold tracking-tight text-[#0B2E33]">EDIT & EXPORT</h3>
              <p className="text-xs text-[#3D4A47] max-w-xs leading-relaxed">
                Refine recommendations inside the editor, verify formatting, and print or export.
              </p>
            </div>

          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="mt-auto border-t border-[#0B2E33]/10 bg-[#F2EFE9] py-10 text-center text-xs text-[#3D4A47] z-10 font-mono">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <p>© 2026 ATS Resumer. System calibrated for high-precision resume scoring.</p>
        </div>
      </footer>
    </div>
  );
};
