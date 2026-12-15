import React, { useEffect, useState } from "react";
import { useAuth } from "../context/AuthContext";
import { ArrowRight, ArrowDown, Laptop, Lock, Trash2, CreditCard } from "lucide-react";
import { Reveal, ScanDoc, ScoreDial, useInView, Wordmark } from "../components/ui";
import { LEGAL_PAGES } from "../config/legalPages";

interface LandingProps {
  setCurrentPage: (page: any) => void;
}

const ROLES = [
  "Frontend Developer", "Java Backend", "Data Analyst", "SDE 1", "Full-Stack (MERN)", "QA Automation",
  "Android Developer", "DevOps Trainee", "Business Analyst", "Cloud Support", "Python Developer", "UI/UX Intern",
];

export const Landing: React.FC<LandingProps> = ({ setCurrentPage }) => {
  const { user } = useAuth();
  const [heroOn, setHeroOn] = useState(false);

  useEffect(() => {
    const id = setTimeout(() => setHeroOn(true), 350);
    return () => clearTimeout(id);
  }, []);

  const handleCTA = () => setCurrentPage(user ? "dashboard" : "auth");

  return (
    <div className="relative overflow-x-clip">
      {/* ─── HERO ─────────────────────────────────────────── */}
      <section className="relative">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 pt-10 pb-20 sm:pt-16 lg:pt-20 lg:pb-28">
          <div className="grid grid-cols-1 items-center gap-14 lg:grid-cols-12 lg:gap-10">
            <div className="lg:col-span-6 xl:col-span-6">
              <p className="eyebrow rise flex items-center gap-2">
                <span className="h-px w-6 bg-slate-400" />
                For freshers and early-career tech roles
              </p>

              <h1 className="rise mt-6 text-[3.1rem] leading-[0.98] sm:text-[4.4rem] lg:text-[5.2rem] tracking-[-0.02em]" style={{ "--d": "80ms" } as React.CSSProperties}>
                A robot reads your resume{" "}
                <em className={`marker ${heroOn ? "is-on" : ""}`}>before</em>{" "}
                any recruiter does.
              </h1>

              <p className="rise mt-7 max-w-xl text-lg leading-relaxed text-slate-600" style={{ "--d": "160ms" } as React.CSSProperties}>
                Most companies filter applications with an ATS first. Drop in your resume and the job post. In about a minute
                you'll see your match score, the exact keywords you're missing, and a rewritten resume you can send.
              </p>

              <div className="rise mt-9 flex flex-col gap-3 sm:flex-row sm:items-center" style={{ "--d": "240ms" } as React.CSSProperties}>
                <button onClick={handleCTA} className="btn btn-marker !px-6 !py-3.5 !text-base">
                  Scan my resume free
                  <ArrowRight className="btn-arrow h-4 w-4" />
                </button>
                <button onClick={() => setCurrentPage("pricing")} className="btn btn-line !px-6 !py-3.5 !text-base">
                  See pricing
                </button>
              </div>

              <ul className="rise mt-8 flex flex-wrap gap-x-6 gap-y-2 text-sm text-slate-500" style={{ "--d": "320ms" } as React.CSSProperties}>
                <li className="flex items-center gap-2"><Dot /> Free scans when you sign up</li>
                <li className="flex items-center gap-2"><Dot /> No card needed</li>
                <li className="flex items-center gap-2"><Dot /> PDF or DOCX</li>
              </ul>
            </div>

            <div className="relative lg:col-span-6 flex justify-center lg:justify-end">
              <div className="rise relative w-full max-w-[440px]" style={{ "--d": "200ms" } as React.CSSProperties}>
                <ScanDoc />
                {/* red-pen sticky note */}
                <div className="hidden sm:block absolute -bottom-16 right-2 sm:-right-6 lg:-left-24 lg:right-auto lg:-bottom-24 w-52 rotate-[-4deg] rounded-md bg-[#FFF6D6] px-4 py-3 shadow-[0_14px_30px_-16px_rgba(23,32,27,.5)] border border-[#EADFB5]">
                  <p className="font-mono text-[10px] uppercase tracking-widest text-pen">Fix this</p>
                  <p className="mt-1 text-[13px] leading-snug text-ink">
                    Name the test tool. <span className="italic">"Wrote unit tests in Jest"</span> beats "wrote tests".
                  </p>
                </div>
              </div>
            </div>
          </div>

          <div className="mt-16 hidden lg:flex justify-center">
            <a href="#what-you-get" className="flex items-center gap-2 text-xs font-mono uppercase tracking-widest text-slate-400 hover:text-ink transition-colors">
              <ArrowDown className="h-3.5 w-3.5 animate-bounce" /> See what you get
            </a>
          </div>
        </div>
      </section>

      {/* ─── ROLES MARQUEE ───────────────────────────────── */}
      <section className="border-y border-ink/10 bg-paper-deep/60 py-5" aria-label="Roles we are tuned for">
        <div className="flex items-center gap-6">
          <p className="eyebrow shrink-0 pl-4 sm:pl-8 hidden sm:block">Tuned for</p>
          <div className="relative flex-1 overflow-hidden [mask-image:linear-gradient(90deg,transparent,#000_8%,#000_92%,transparent)]">
            <div className="marquee flex w-max gap-3">
              {[...ROLES, ...ROLES].map((r, i) => (
                <span key={i} className="whitespace-nowrap rounded-full border border-ink/15 bg-sheet px-4 py-1.5 text-sm text-slate-600">
                  {r}
                </span>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* ─── WHAT YOU GET ────────────────────────────────── */}
      <section id="what-you-get" className="scroll-mt-20">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-24 sm:py-32">
          <Reveal className="max-w-2xl">
            <p className="eyebrow">What you get back</p>
            <h2 className="mt-4 text-4xl sm:text-5xl leading-[1.05]">
              Not a vague grade. <em className="text-slate-500">A to-do list for this exact job.</em>
            </h2>
          </Reveal>

          <div className="mt-16 grid grid-cols-1 gap-6 lg:grid-cols-3">
            <Reveal delay={0} className="card p-7 flex flex-col">
              <Num n="01" />
              <h3 className="mt-5 text-2xl">A score you can act on</h3>
              <p className="mt-2 text-[15px] leading-relaxed text-slate-600">
                See how closely your resume matches this role, on a 0 to 100 scale, and what's pulling it down.
              </p>
              <div className="mt-auto pt-8 flex items-center gap-5">
                <InViewDial score={74} />
                <div className="space-y-1.5 text-sm">
                  <p className="text-amber-700 font-medium">Good, with gaps</p>
                  <p className="text-slate-500 leading-snug">Add 3 missing skills to cross 80.</p>
                </div>
              </div>
            </Reveal>

            <Reveal delay={120} className="card p-7 flex flex-col">
              <Num n="02" />
              <h3 className="mt-5 text-2xl">The exact words you're missing</h3>
              <p className="mt-2 text-[15px] leading-relaxed text-slate-600">
                Skills, tools and certifications from the job post, split into what you have and what the ATS can't find.
              </p>
              <KeywordDemo />
            </Reveal>

            <Reveal delay={240} className="card p-7 flex flex-col">
              <Num n="03" />
              <h3 className="mt-5 text-2xl">Bullets that sound sharper</h3>
              <p className="mt-2 text-[15px] leading-relaxed text-slate-600">
                Your experience rewritten with strong verbs and numbers. Edit it, then download it as Word or PDF.
              </p>
              <RewriteDemo />
            </Reveal>
          </div>
        </div>
      </section>

      {/* ─── HOW IT WORKS ────────────────────────────────── */}
      <section className="bg-ink text-paper relative overflow-hidden">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-24 sm:py-28">
          <Reveal className="max-w-2xl">
            <p className="eyebrow !text-paper/50">How it works</p>
            <h2 className="mt-4 text-4xl sm:text-5xl leading-[1.05] !text-paper">
              Three steps. <em className="text-marker">About a minute.</em>
            </h2>
          </Reveal>

          <ol className="mt-16 grid grid-cols-1 gap-10 md:grid-cols-3 md:gap-8 relative">
            <div aria-hidden className="hidden md:block absolute top-7 left-[8%] right-[8%] border-t border-dashed border-paper/20" />
            {[
              { t: "Drop your resume", d: "PDF or DOCX. The text is pulled out right in your browser." },
              { t: "Paste the job post", d: "The full description works best: skills, tools, responsibilities." },
              { t: "Fix and send", d: "Check your score, add what's missing, and export the rewrite." },
            ].map((s, i) => (
              <Reveal as="li" key={i} delay={i * 140} className="relative">
                <span className="relative z-10 flex h-14 w-14 items-center justify-center rounded-full border border-paper/25 bg-ink font-display text-2xl text-marker">
                  {i + 1}
                </span>
                <h3 className="mt-6 text-2xl !text-paper">{s.t}</h3>
                <p className="mt-2 max-w-xs text-[15px] leading-relaxed text-paper/65">{s.d}</p>
              </Reveal>
            ))}
          </ol>
        </div>
      </section>

      {/* ─── PRIVACY (plain, honest) ─────────────────────── */}
      <section>
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-24 sm:py-32">
          <div className="grid grid-cols-1 gap-12 lg:grid-cols-12">
            <Reveal className="lg:col-span-5">
              <p className="eyebrow">Your data</p>
              <h2 className="mt-4 text-4xl sm:text-5xl leading-[1.05]">What happens to your resume.</h2>
              <p className="mt-5 max-w-md text-[15px] leading-relaxed text-slate-600">
                A resume has your phone number, email and work history on it. Here's exactly where it goes, in plain words.
              </p>
            </Reveal>

            <div className="lg:col-span-7 grid grid-cols-1 sm:grid-cols-2 gap-x-10 gap-y-10">
              {[
                { icon: Laptop, t: "Opened on your device", d: "Your PDF or DOCX is read in your own browser. The original file is never uploaded or stored." },
                { icon: Lock, t: "Only you can see reports", d: "The text is sent over HTTPS to our server and Google's Gemini AI to be scored. Saved reports are locked to your account by database rules." },
                { icon: Trash2, t: "Delete anytime", d: "Remove any saved report from your History page whenever you like." },
                { icon: CreditCard, t: "Payments by Razorpay", d: "Card and UPI details go straight to Razorpay. We never see or store them." },
              ].map((x, i) => (
                <Reveal key={i} delay={i * 90}>
                  <x.icon className="h-5 w-5 text-ink" strokeWidth={1.6} />
                  <h3 className="mt-4 font-sans text-base font-semibold text-ink">{x.t}</h3>
                  <p className="mt-1.5 text-[14.5px] leading-relaxed text-slate-600">{x.d}</p>
                </Reveal>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* ─── FINAL CTA ───────────────────────────────────── */}
      <section className="px-4 sm:px-6 lg:px-8 pb-24">
        <Reveal className="mx-auto max-w-7xl overflow-hidden rounded-3xl bg-marker relative">
          <div className="relative px-8 py-14 sm:px-14 sm:py-20 flex flex-col lg:flex-row lg:items-end lg:justify-between gap-10">
            <h2 className="max-w-2xl text-4xl sm:text-6xl leading-[1] text-ink">
              Your next application deserves a second look.
            </h2>
            <button onClick={handleCTA} className="btn btn-ink !px-7 !py-4 !text-base shrink-0 self-start lg:self-auto">
              Scan my resume free
              <ArrowRight className="btn-arrow h-4 w-4" />
            </button>
          </div>
          <svg aria-hidden className="absolute -right-10 -top-10 h-64 w-64 text-ink/10" viewBox="0 0 100 100">
            <circle cx="50" cy="50" r="46" fill="none" stroke="currentColor" strokeWidth="1" strokeDasharray="2 4" />
            <circle cx="50" cy="50" r="32" fill="none" stroke="currentColor" strokeWidth="1" />
          </svg>
        </Reveal>
      </section>

      {/* ─── FOOTER ──────────────────────────────────────── */}
      <footer className="border-t border-ink/10">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-10 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-6">
          <Wordmark onClick={() => window.scrollTo({ top: 0, behavior: "smooth" })} />
          <div className="flex flex-wrap items-center gap-6 text-sm text-slate-500">
            <button onClick={() => setCurrentPage("pricing")} className="hover:text-ink">Pricing</button>
            <button onClick={() => setCurrentPage("auth")} className="hover:text-ink">Sign in</button>
            {LEGAL_PAGES.map((l) => (
              <button key={l.id} onClick={() => setCurrentPage(l.id)} className="hover:text-ink">{l.label}</button>
            ))}
            <span>© {new Date().getFullYear()} ATS Resumer · Made in India</span>
          </div>
        </div>
      </footer>
    </div>
  );
};

const Dot = () => <span className="h-1.5 w-1.5 rounded-full bg-teal-500" />;

const Num: React.FC<{ n: string }> = ({ n }) => <span className="font-mono text-xs text-slate-400">{n}</span>;

const InViewDial: React.FC<{ score: number }> = ({ score }) => {
  const [ref, inView] = useInView<HTMLDivElement>({ threshold: 0.5 });
  return (
    <div ref={ref}>
      <ScoreDial score={inView ? score : 0} size={92} stroke={8} showLabel={false} />
    </div>
  );
};

const KeywordDemo: React.FC = () => {
  const [ref, inView] = useInView<HTMLDivElement>({ threshold: 0.4 });
  const hit = ["React", "TypeScript", "REST APIs", "Git"];
  const miss = ["Jest", "Redux", "CI/CD"];
  return (
    <div ref={ref} className="mt-auto pt-8 space-y-3">
      <div className="flex flex-wrap gap-1.5">
        {hit.map((k, i) => (
          <span key={k} className={`chip chip-match ${inView ? "pop" : "opacity-0"}`} style={{ "--d": `${i * 90}ms` } as React.CSSProperties}>✓ {k}</span>
        ))}
      </div>
      <div className="flex flex-wrap gap-1.5">
        {miss.map((k, i) => (
          <span key={k} className={`chip chip-miss ${inView ? "pop" : "opacity-0"}`} style={{ "--d": `${400 + i * 90}ms` } as React.CSSProperties}>+ {k}</span>
        ))}
      </div>
    </div>
  );
};

const RewriteDemo: React.FC = () => {
  const [ref, inView] = useInView<HTMLDivElement>({ threshold: 0.5 });
  return (
    <div ref={ref} className="mt-auto pt-8 space-y-3 text-[13.5px] leading-snug">
      <p className="text-slate-400">
        <span className={`pen-strike ${inView ? "is-on" : ""}`}>Helped the team with APIs in a college project.</span>
      </p>
      <p className={`rounded-lg bg-paper px-3 py-2.5 text-ink border border-ink/10 transition-all duration-700 ${inView ? "opacity-100 translate-y-0" : "opacity-0 translate-y-2"}`} style={{ transitionDelay: "500ms" }}>
        <strong className="font-semibold">Built</strong> 6 REST APIs in Node.js for a campus app used by{" "}
        <strong className="font-semibold">2,000 students</strong>.
      </p>
    </div>
  );
};
