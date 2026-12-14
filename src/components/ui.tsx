import React, { useEffect, useRef, useState } from "react";

/* Small shared building blocks for the ATS Resumer look. */

export const prefersReducedMotion = () =>
  typeof window !== "undefined" && window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;

/* ── Brand ─────────────────────────────────────────────── */
export const LogoMark: React.FC<{ className?: string }> = ({ className = "h-9 w-9" }) => (
  <svg viewBox="0 0 32 32" className={className} aria-hidden="true">
    <rect width="32" height="32" rx="8" fill="#17201B" />
    <path d="M9 6.5h10l4.5 4.5v14.5H9z" fill="#F4F0E6" />
    <path d="M19 6.5v4.5h4.5" fill="#D8D1BF" />
    <rect x="11.5" y="13" width="9.5" height="2" rx="1" fill="#C7BFAD" />
    <rect x="10.5" y="16.6" width="11.5" height="3.2" rx="1" fill="#D4F25A" />
    <rect x="11.5" y="17.6" width="8" height="1.2" rx=".6" fill="#17201B" />
    <rect x="11.5" y="21.5" width="6" height="2" rx="1" fill="#C7BFAD" />
  </svg>
);

export const Wordmark: React.FC<{ onClick?: () => void }> = ({ onClick }) => (
  <button onClick={onClick} className="group flex items-center gap-2.5" aria-label="ATS Resumer home">
    <span className="transition-transform duration-300 group-hover:-rotate-6">
      <LogoMark />
    </span>
    <span className="flex items-baseline gap-1.5">
      <span className="font-display text-[1.6rem] leading-none text-ink">Resumer</span>
      <span className="font-mono text-[10px] font-medium tracking-[0.16em] text-slate-500 border border-slate-300 rounded px-1 py-px">ATS</span>
    </span>
  </button>
);

/* ── Scroll reveal ─────────────────────────────────────── */
export function useInView<T extends Element>(options: IntersectionObserverInit = { threshold: 0.2 }) {
  const ref = useRef<T | null>(null);
  const [inView, setInView] = useState(false);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    if (typeof IntersectionObserver === "undefined" || prefersReducedMotion()) {
      setInView(true);
      return;
    }
    const io = new IntersectionObserver(([entry]) => {
      if (entry.isIntersecting) {
        setInView(true);
        io.disconnect();
      }
    }, options);
    io.observe(el);
    return () => io.disconnect();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  return [ref, inView] as const;
}

export const Reveal: React.FC<{
  children: React.ReactNode;
  delay?: number;
  className?: string;
  as?: "div" | "section" | "li";
}> = ({ children, delay = 0, className = "", as = "div" }) => {
  const [ref, inView] = useInView<HTMLElement>({ threshold: 0.15 });
  const Tag = as as any;
  return (
    <Tag ref={ref} className={`reveal ${inView ? "is-in" : ""} ${className}`} style={{ "--d": `${delay}ms` } as React.CSSProperties}>
      {children}
    </Tag>
  );
};

/* ── Numbers that count up ─────────────────────────────── */
export function useCountUp(target: number, durationMs = 1100, start = true) {
  const [value, setValue] = useState(0);
  useEffect(() => {
    if (!start) return;
    if (prefersReducedMotion()) {
      setValue(target);
      return;
    }
    let raf = 0;
    const t0 = performance.now();
    const tick = (now: number) => {
      const p = Math.min(1, (now - t0) / durationMs);
      const eased = 1 - Math.pow(1 - p, 3);
      setValue(Math.round(target * eased));
      if (p < 1) raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [target, durationMs, start]);
  return value;
}

/* ── Score helpers ─────────────────────────────────────── */
export function scoreTone(score: number) {
  if (score >= 80) return { color: "#2F7550", soft: "#EEF5EF", label: "Strong match", text: "text-teal-700" };
  if (score >= 60) return { color: "#B7861A", soft: "#FBF3DF", label: "Good, with gaps", text: "text-amber-700" };
  if (score >= 40) return { color: "#D06A2C", soft: "#FCEFE6", label: "Needs tailoring", text: "text-orange-700" };
  return { color: "#D04A2C", soft: "#FCF0EB", label: "Likely filtered out", text: "text-rose-700" };
}

export const ScoreDial: React.FC<{ score: number; size?: number; stroke?: number; animate?: boolean; showLabel?: boolean }> = ({
  score,
  size = 148,
  stroke = 9,
  animate = true,
  showLabel = true,
}) => {
  const shown = useCountUp(score, 1300, animate);
  const value = animate ? shown : score;
  const r = 50 - stroke / 2 - 1;
  const tone = scoreTone(value);
  // tick marks around the dial, like a gauge
  const ticks = Array.from({ length: 40 });
  return (
    <div className="relative" style={{ width: size, height: size }}>
      <svg viewBox="0 0 100 100" className="h-full w-full -rotate-90">
        {ticks.map((_, i) => {
          const a = (i / ticks.length) * Math.PI * 2;
          const r1 = 49.5, r2 = i % 5 === 0 ? 46.5 : 47.8;
          return (
            <line key={i} x1={50 + r1 * Math.cos(a)} y1={50 + r1 * Math.sin(a)} x2={50 + r2 * Math.cos(a)} y2={50 + r2 * Math.sin(a)}
              stroke="#17201B" strokeOpacity={i % 5 === 0 ? 0.25 : 0.1} strokeWidth="0.6" />
          );
        })}
        <circle cx="50" cy="50" r={r - 3} fill="none" stroke="#EBE5D6" strokeWidth={stroke} />
        <circle
          cx="50" cy="50" r={r - 3} fill="none" stroke={tone.color} strokeWidth={stroke} strokeLinecap="round"
          strokeDasharray={2 * Math.PI * (r - 3)}
          strokeDashoffset={2 * Math.PI * (r - 3) * (1 - value / 100)}
          style={{ transition: "stroke .4s" }}
        />
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center">
        <span className="font-display leading-none text-ink tabular-nums" style={{ fontSize: size * 0.34 }}>{value}</span>
        {showLabel && <span className="font-mono text-[10px] tracking-widest text-slate-400 mt-1">/ 100</span>}
      </div>
      <span className="sr-only">{`Score ${score} out of 100`}</span>
    </div>
  );
};

/* ── The "scanned resume" illustration ─────────────────────
   A paper resume with a scan beam passing over it. Words the job asks for
   get highlighted as the beam reaches them; missing ones get a red-pen note.
   Used in the landing hero and on the analysing screen. */
type Token = { t: string; k?: "hit" | "miss" };
const LINES: { y: number; tokens: Token[]; head?: boolean }[] = [
  { y: 0, head: true, tokens: [{ t: "Priya Nair" }] },
  { y: 1, tokens: [{ t: "Frontend Developer · Bengaluru" }] },
  { y: 2.4, tokens: [{ t: "EXPERIENCE" }] },
  { y: 3.3, tokens: [{ t: "Built dashboards in " }, { t: "React", k: "hit" }, { t: " and " }, { t: "TypeScript", k: "hit" }] },
  { y: 4.2, tokens: [{ t: "Integrated " }, { t: "REST APIs", k: "hit" }, { t: " for 400+ users" }] },
  { y: 5.1, tokens: [{ t: "Wrote tests for every release" }, { t: "  Jest?", k: "miss" }] },
  { y: 6.5, tokens: [{ t: "SKILLS" }] },
  { y: 7.4, tokens: [{ t: "Git", k: "hit" }, { t: " · HTML/CSS · " }, { t: "Agile", k: "hit" }, { t: " · Figma" }] },
  { y: 8.3, tokens: [{ t: "State management" }, { t: "  Redux?", k: "miss" }] },
];

export const ScanDoc: React.FC<{ score?: number; periodMs?: number; filename?: string; compact?: boolean; showScore?: boolean; abstract?: boolean }> = ({
  score = 86,
  periodMs = 7000,
  filename = "priya_nair_resume.pdf",
  compact = false,
  showScore = true,
  abstract = false,
}) => {
  const [t, setT] = useState(() => (prefersReducedMotion() ? 0.9 : 0));
  useEffect(() => {
    if (prefersReducedMotion()) return;
    const t0 = performance.now();
    const id = setInterval(() => setT(((performance.now() - t0) % periodMs) / periodMs), 60);
    return () => clearInterval(id);
  }, [periodMs]);

  // beam runs over the first 60% of the loop; then the score shows; then a short rest
  const beam = Math.min(1, t / 0.6);
  const lastY = 8.3;
  const reached = (y: number) => beam * (lastY + 1) >= y + 0.6;
  const scoreOn = t > 0.62 && t < 0.97;
  const hits = LINES.flatMap((l) => l.tokens.filter((x) => x.k === "hit" && reached(l.y))).length;
  const shownScore = scoreOn ? Math.min(score, Math.round(score * Math.min(1, (t - 0.62) / 0.12))) : Math.round(hits * 9);

  return (
    <div className={`relative ${compact ? "w-full max-w-sm" : "w-full max-w-[440px]"}`}>
      {/* sheet stack behind */}
      <div className="absolute inset-0 translate-x-3 translate-y-3 rotate-[1.5deg] rounded-[14px] bg-paper-deep border border-ink/10" />
      <div className="relative overflow-hidden rounded-[14px] bg-sheet border border-ink/15 shadow-[0_30px_60px_-30px_rgba(23,32,27,.45)]">
        {/* header bar */}
        <div className="flex items-center justify-between border-b border-ink/10 px-4 py-2.5">
          <span className="font-mono text-[10.5px] text-slate-500 truncate">{filename}</span>
          <span className="flex items-center gap-1.5 font-mono text-[10px] uppercase tracking-widest text-slate-500">
            <span className="live-dot h-1.5 w-1.5 rounded-full bg-teal-500" />
            {t < 0.6 ? "Scanning" : "Scored"}
          </span>
        </div>

        <div className={`relative ${compact ? "px-5 py-5" : "px-6 py-6"}`}>
          {/* the beam */}
          {t < 0.6 && (
            <div
              className="pointer-events-none absolute left-0 right-0 h-14 z-10"
              style={{ top: `calc(${beam * 100}% - 40px)`, background: "linear-gradient(180deg, transparent, rgba(212,242,90,.35) 70%, rgba(150,190,30,.9) 72%, transparent 74%)" }}
            />
          )}

          <div className="space-y-[7px]">
            {LINES.map((line, i) => (
              <div
                key={i}
                className={
                  line.head
                    ? "font-display text-[26px] leading-tight text-ink"
                    : line.tokens[0].t === line.tokens[0].t.toUpperCase() && line.tokens.length === 1 && line.y > 2
                    ? "pt-2 font-mono text-[10px] tracking-[0.2em] text-slate-400"
                    : "text-[13px] leading-6 text-slate-600"
                }
              >
                {line.tokens.map((tok, j) =>
                  abstract ? (
                    <span
                      key={j}
                      className={`inline-block h-[0.62em] rounded-sm align-middle mr-1 transition-colors duration-500 ${
                        tok.k === "hit" && reached(line.y) ? "bg-marker" : tok.k === "miss" ? (reached(line.y) ? "bg-pen/40" : "bg-transparent") : line.head ? "bg-ink/75" : "bg-ink/12"
                      }`}
                      style={{ width: `${Math.max(2, tok.t.length * (line.head ? 0.5 : 0.42))}em` }}
                    />
                  ) : tok.k === "hit" ? (
                    <span key={j} className={`marker text-ink ${reached(line.y) ? "is-on" : ""}`}>{tok.t}</span>
                  ) : tok.k === "miss" ? (
                    <span
                      key={j}
                      className={`font-mono text-[11px] text-pen transition-opacity duration-500 ${reached(line.y) ? "opacity-100" : "opacity-0"}`}
                      style={{ fontStyle: "italic" }}
                    >
                      {tok.t}
                    </span>
                  ) : (
                    <span key={j}>{tok.t}</span>
                  )
                )}
              </div>
            ))}
          </div>
        </div>

        {/* score footer */}
        {showScore && (
          <div className="flex items-center justify-between border-t border-dashed border-ink/15 bg-paper/60 px-5 py-3">
            <div className="flex items-center gap-2 font-mono text-[11px] text-slate-500">
              <span className="chip chip-match !py-1">{hits} matched</span>
              <span className={`chip chip-miss !py-1 transition-opacity duration-500 ${beam > 0.65 ? "opacity-100" : "opacity-30"}`}>2 missing</span>
            </div>
            <div className="flex items-baseline gap-1">
              <span className="font-display text-3xl leading-none text-ink tabular-nums">{shownScore}</span>
              <span className="font-mono text-[10px] text-slate-400">/100</span>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

/* ── Empty state illustration: a small stack of blank pages ── */
export const PaperStack: React.FC<{ className?: string }> = ({ className = "h-24 w-24" }) => (
  <svg viewBox="0 0 96 96" className={className} aria-hidden="true">
    <rect x="26" y="14" width="46" height="60" rx="5" fill="#EBE5D6" stroke="#17201B" strokeOpacity=".15" transform="rotate(8 49 44)" />
    <rect x="22" y="16" width="46" height="60" rx="5" fill="#F4F0E6" stroke="#17201B" strokeOpacity=".18" transform="rotate(-4 45 46)" />
    <rect x="24" y="18" width="46" height="60" rx="5" fill="#FFFDF7" stroke="#17201B" strokeOpacity=".25" />
    <rect x="31" y="27" width="24" height="4" rx="2" fill="#17201B" opacity=".75" />
    <rect x="31" y="37" width="32" height="3" rx="1.5" fill="#C9C0AC" />
    <rect x="29.5" y="44" width="35" height="6" rx="2" fill="#D4F25A" />
    <rect x="31" y="45.5" width="26" height="3" rx="1.5" fill="#17201B" opacity=".6" />
    <rect x="31" y="55" width="28" height="3" rx="1.5" fill="#C9C0AC" />
    <rect x="31" y="62" width="20" height="3" rx="1.5" fill="#C9C0AC" />
  </svg>
);
