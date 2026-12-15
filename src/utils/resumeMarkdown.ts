/**
 * Resume Markdown helpers shared by the Results page and the unit tests.
 * Kept free of React/DOM imports so Node can run the tests directly.
 */

/** Escape text for safe insertion into HTML. */
export function escapeHtml(text: string): string {
  return text
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

/* ─── Markdown normaliser ──────────────────────────────────────────────────── */
export function normalizeResume(raw: string): string {
  return raw
    // ── Step 1: convert escape sequences to real characters ──────────────────
    .replace(/\\n/g, "\n")
    .replace(/\\t/g, "\t")

    // ── Step 2: defensive split — insert \n\n before any ## heading or \n
    //    before any * bullet that Gemini placed inline without a newline.
    //    Uses zero-width lookbehind so heading chars are NOT consumed.
    //
    //    Rule A: insert blank line before the START of a heading (#, ##, ###)
    //    Lookbehind [^\n#] ensures we match only once (before the first #)
    //    and never trigger between the # chars of ## or ###.
    .replace(/(?<=[^\n#])(?=#{1,3} )/g, "\n\n")
    //    Rule B: insert newline before '* ' bullet following non-newline non-* text
    //    ...unless that "*" closes an *italic* span opened earlier on the line.
    .replace(/(?<=[^\n*])(?=\* )/g, (_m: string, offset: number, str: string) => {
      const lineStart = str.lastIndexOf("\n", offset - 1) + 1;
      const before = str.slice(lineStart, offset);
      return /(^|[^*])\*(?=[^\s*])[^*]*$/.test(before) ? "" : "\n";
    })

    // ── Step 3: normalise * bullets at start of line to - ────────────────────
    .replace(/^\* /gm, "- ")

    // ── Step 4: collapse excess blank lines ──────────────────────────────────
    .replace(/\n{3,}/g, "\n\n")
    .trim();
}



/* ─── Markdown → HTML ──────────────────────────────────────────────────────── */
export function renderMarkdown(raw: string): string {
  let md = normalizeResume(raw);

  // Escape HTML entities first
  md = escapeHtml(md);

  // Headings (must come before bold to avoid double-processing)
  md = md.replace(/^# (.+)$/gm,
    '<h1 class="resume-h1">$1</h1>');
  md = md.replace(/^## (.+)$/gm,
    '<h2 class="resume-h2">$1</h2>');
  md = md.replace(/^### (.+)$/gm,
    '<h3 class="resume-h3">$1</h3>');

  // Bold
  md = md.replace(/\*\*(.+?)\*\*/g, "<strong>$1</strong>");
  // Italic
  md = md.replace(/\*(.+?)\*/g, "<em>$1</em>");

  // Bullet lines → <li>
  md = md.replace(/^[-•]\s+(.+)$/gm,
    '<li class="resume-li">$1</li>');

  // Wrap consecutive <li> blocks in <ul>
  md = md.replace(/(?:<li[^>]*>[^\n]*<\/li>(?:\n|$))+/g, (block) =>
    `<ul class="resume-ul">${block.trimEnd()}</ul>\n`
  );

  // Remaining non-empty lines that aren't HTML tags → <p>
  const lines = md.split("\n");
  const out: string[] = [];
  for (const line of lines) {
    const t = line.trim();
    if (!t) { out.push(""); continue; }
    if (/^<\/?(h[1-6]|ul|li|p|div|br)\b/.test(t)) {
      out.push(t);
    } else {
      out.push(`<p class="resume-p">${t}</p>`);
    }
  }

  return out.join("\n");
}
