// Checks the AI's keyword matches against the resume the user actually
// uploaded. The model must quote the resume words behind every match; a
// match whose quote is not in the resume (and whose keyword is not either)
// is moved to the missing list. This stops skills the model invented, or
// borrowed from its own rewrite, from inflating the score.

export interface KeywordEvidence {
  keyword: string;
  resume_quote: string;
}

export interface VerifiedKeywords {
  matched: string[];
  missing: string[];
  /** Keywords the model claimed as matched but could not back with resume text. */
  rejected: string[];
}

/** Lowercase, unify quotes and dashes, collapse whitespace. */
export function normalizeForMatch(text: string): string {
  return text
    .normalize("NFKC")
    .toLowerCase()
    .replace(/[‘’]/g, "'")
    .replace(/[“”]/g, '"')
    .replace(/[‐-―−]/g, "-")
    .replace(/\s+/g, " ")
    .trim();
}

function escapeRegExp(text: string): string {
  return text.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

/** True when `term` appears in `text` as a whole word (both already normalized). */
function containsTerm(text: string, term: string): boolean {
  if (!term) return false;
  return new RegExp(`(^|[^a-z0-9])${escapeRegExp(term)}($|[^a-z0-9])`).test(text);
}

export function verifyKeywordMatches(
  resumeText: string,
  evidence: unknown,
  missingKeywords: unknown,
): VerifiedKeywords {
  const resume = normalizeForMatch(resumeText);
  const matched: string[] = [];
  const rejected: string[] = [];
  const seen = new Set<string>();

  for (const item of Array.isArray(evidence) ? evidence : []) {
    const keyword = typeof item?.keyword === "string" ? item.keyword.trim() : "";
    if (!keyword) continue;
    const key = normalizeForMatch(keyword);
    if (seen.has(key)) continue;
    seen.add(key);

    const quote = typeof item?.resume_quote === "string" ? normalizeForMatch(item.resume_quote) : "";
    const quoteFound = quote.length >= 2 && resume.includes(quote);
    if (quoteFound || containsTerm(resume, key)) {
      matched.push(keyword);
    } else {
      rejected.push(keyword);
    }
  }

  const matchedKeys = new Set(matched.map(normalizeForMatch));
  const missing: string[] = [];
  const missingKeys = new Set<string>();
  const candidates = [
    ...rejected,
    ...(Array.isArray(missingKeywords) ? missingKeywords : []),
  ];
  for (const raw of candidates) {
    if (typeof raw !== "string" || !raw.trim()) continue;
    const key = normalizeForMatch(raw);
    if (matchedKeys.has(key) || missingKeys.has(key)) continue;
    missingKeys.add(key);
    missing.push(raw.trim());
  }

  return { matched, missing, rejected };
}

/**
 * Missing keywords that the rewritten resume mentions although the original
 * never did: signs the rewrite claimed a skill the candidate did not list.
 */
export function findIntroducedKeywords(
  originalResume: string,
  rewrittenResume: string,
  missingKeywords: string[],
): string[] {
  const original = normalizeForMatch(originalResume);
  const rewritten = normalizeForMatch(rewrittenResume);
  return missingKeywords.filter((kw) => {
    const key = normalizeForMatch(kw);
    return containsTerm(rewritten, key) && !containsTerm(original, key);
  });
}
