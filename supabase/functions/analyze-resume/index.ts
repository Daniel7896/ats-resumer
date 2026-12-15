// Deno Edge Function: analyze-resume
import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.39.8";
import { findIntroducedKeywords, verifyKeywordMatches } from "../_shared/keywordEvidence.ts";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};

interface MatchingRole {
  title: string;
  fit_score: number;
  reason: string;
  skills_to_build: string[];
}

const cleanText = (v: unknown, max: number) =>
  typeof v === "string" ? v.trim().slice(0, max) : "";

// Keep only well-formed roles, cap sizes, sort best fit first.
function cleanRoles(raw: unknown): MatchingRole[] {
  if (!Array.isArray(raw)) return [];
  return raw
    .map((r: any) => ({
      title: cleanText(r?.title, 80),
      fit_score: Math.max(0, Math.min(100, Math.round(Number(r?.fit_score) || 0))),
      reason: cleanText(r?.reason, 300),
      skills_to_build: (Array.isArray(r?.skills_to_build) ? r.skills_to_build : [])
        .map((k: unknown) => cleanText(k, 40))
        .filter(Boolean)
        .slice(0, 4),
    }))
    .filter((r) => r.title.length > 0)
    .sort((a, b) => b.fit_score - a.fit_score)
    .slice(0, 6);
}

serve(async (req) => {
  // Handle CORS Preflight
  if (req.method === "OPTIONS") {
    return new Response("ok", { headers: corsHeaders });
  }

  try {
    const authHeader = req.headers.get("Authorization");
    if (!authHeader) {
      return new Response(JSON.stringify({ error: "Missing Authorization header" }), {
        status: 401,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    // Initialize Supabase Client with User Auth Context
    const supabaseClient = createClient(
      Deno.env.get("SUPABASE_URL") ?? "",
      Deno.env.get("SUPABASE_ANON_KEY") ?? "",
      { global: { headers: { Authorization: authHeader } } }
    );

    // Initialize Admin Supabase Client for bypass RLS limits checks
    const supabaseAdmin = createClient(
      Deno.env.get("SUPABASE_URL") ?? "",
      Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") ?? ""
    );

    // Get User Auth Details
    const {
      data: { user },
      error: userError,
    } = await supabaseClient.auth.getUser();

    if (userError || !user) {
      return new Response(JSON.stringify({ error: "Unauthorized user token" }), {
        status: 401,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const userId = user.id;

    // 1. Parse and validate the request body before spending a credit
    const { resume_text, job_description, resume_filename } = await req.json();

    if (!resume_text || !job_description) {
      return new Response(JSON.stringify({ error: "Missing resume_text or job_description" }), {
        status: 400,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    // Prevent token abuse
    if (resume_text.length > 50000 || job_description.length > 20000) {
      return new Response(JSON.stringify({ error: "Input text exceeds maximum allowed characters" }), {
        status: 400,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    // 2. Atomically take one credit. Returns NULL when the balance is zero.
    // If the analysis below fails for any reason, the credit is given back,
    // so a credit is only really spent on a successful analysis.
    const { data: balanceAfter, error: reserveError } = await supabaseAdmin.rpc("consume_credit", {
      p_user_id: userId,
      p_note: resume_filename ? `Analysis: ${String(resume_filename).slice(0, 120)}` : "Analysis",
    });

    if (reserveError) {
      console.error("Credit reservation error:", reserveError);
      return new Response(JSON.stringify({ error: "Could not check your credit balance. Please try again." }), {
        status: 500,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    if (balanceAfter === null) {
      return new Response(
        JSON.stringify({
          error: "Out of credits",
          code: "NO_CREDITS",
          message: "You have no credits left. Buy a credit pack to run another analysis.",
          credits: 0,
        }),
        {
          status: 402,
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        }
      );
    }

    // Give the credit back if anything below fails.
    let reserved = true;
    const refund = async () => {
      if (!reserved) return;
      reserved = false;
      const { error } = await supabaseAdmin.rpc("refund_credit", { p_user_id: userId });
      if (error) console.error("Credit refund error:", error);
    };

    try {
    // 3. Call Gemini API
    const geminiApiKey = Deno.env.get("GEMINI_API_KEY");
    if (!geminiApiKey) {
      return new Response(JSON.stringify({ error: "Gemini API key is not configured on the server" }), {
        status: 500,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const geminiUrl = "https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent";

    const promptText = `
You are an expert ATS (Applicant Tracking System) analyst with 10+ years experience evaluating resumes at FAANG-tier companies. You are also a professional resume writer.

═══════════════════════════════════════════════════════════
FEW-SHOT CALIBRATION EXAMPLES (study these before scoring)
═══════════════════════════════════════════════════════════

EXAMPLE A — Score: 87
  JD required: Python, Django, REST APIs, PostgreSQL, Docker, CI/CD, Agile, Git
  Resume had:  Python, Django, REST APIs, PostgreSQL, Docker, Git, Agile (7/8 = 87%)
  Role match:  Backend Engineer → Backend Developer (strong match)
  Reasoning:   One missing skill (CI/CD) in an otherwise tightly matched profile.

EXAMPLE B — Score: 62
  JD required: React, TypeScript, GraphQL, Jest, Figma, Storybook, Accessibility
  Resume had:  React, TypeScript, Jest (3/7 = 43%)
  Role match:  Frontend Developer → UI Developer (reasonable match)
  Reasoning:   Core framework present but tooling gaps (GraphQL, Figma, Storybook) drop the score.

EXAMPLE C — Score: 31
  JD required: Machine Learning, PyTorch, TensorFlow, MLOps, Kubernetes, A/B Testing, Statistics
  Resume had:  Python, some data analysis (1/7 = 14%)
  Role match:  Data Analyst → ML Engineer (weak match)
  Reasoning:   General Python present but no ML-specific stack. Clear role mismatch.

═══════════════════════════════════════════════════════════
NOW ANALYSE THE FOLLOWING:
═══════════════════════════════════════════════════════════

Job Description:
---
${job_description}
---

Candidate Resume:
---
${resume_text}
---

━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
TASK 1 — ATS Score: Chain-of-Thought Approach
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
Follow these steps IN ORDER to derive ats_score:

STEP A: Extract every distinct keyword, tool, skill, framework, certification, and domain term from the job description. Count them — call this JD_TOTAL.

STEP B: For each JD keyword, check if an equivalent term is written in the Candidate Resume above (allow synonyms: e.g. "k8s" = "Kubernetes", "ML" = "Machine Learning"). Only the original resume counts — never your rewrite, and never skills the candidate "probably" has. Count matches — call this MATCHED.

STEP C: Calculate keyword_ratio = MATCHED / JD_TOTAL (as a percentage).

STEP D: Check role/title match:
  - Strong (same title family)   → +5 bonus points
  - Moderate (adjacent field)    → 0 adjustment
  - Weak (different domain)      → -10 penalty points

STEP E: Apply experience-level adjustment:
  - JD wants senior/lead but resume shows junior/no management → -8 points
  - Good level match                                           → 0 adjustment
  - Candidate is overqualified (senior applying to mid)        → -3 points

STEP F: Final score = ROUND(keyword_ratio + title_bonus + experience_adjustment)
  - Clamp to range [0, 100]
  - Do NOT snap to round numbers (avoid 0, 25, 50, 75, 100 unless genuinely correct)

Return ONLY the final integer in ats_score — do NOT include your reasoning steps.

━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
TASK 2 — matched_evidence
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
For every keyword, tool, framework, certification, and domain term from the JD that IS written in the Candidate Resume above, return one item:
- keyword:      the JD's exact spelling (e.g. "Node.js" not "nodejs")
- resume_quote: the words from the Candidate Resume that show it, copied character-for-character (a few words, e.g. "ReactJS" or "unit tests with Jest")
Rules:
- Synonyms count only when the resume actually uses the synonym — quote it (e.g. keyword "React", resume_quote "ReactJS")
- Do NOT include a keyword because it is related to something the candidate did, because they "probably" know it, or because you will mention it in the rewrite. If you cannot quote it from the resume, it belongs in missing_keywords.
- Every quote is checked against the resume text; matches whose quote is not found are discarded.
- Be exhaustive — do not skip minor matches

━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
TASK 3 — missing_keywords
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
List every keyword, tool, skill, and certification from the JD that is ABSENT from the Candidate Resume (everything you could not quote in TASK 2).
Rules:
- Prioritise critical/required skills over nice-to-haves
- Keep the list focused (max 15 items) — only genuinely missing terms
- Use JD's exact spelling

━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
TASK 4 — section_feedback (3 keys: summary, experience, skills)
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
For each key write 2–4 concise, specific, actionable sentences. Reference actual terms from the JD.
- summary:    What headline, value proposition, and target-role keywords to add to the top of the resume.
- experience: Which existing achievements to reframe, and which JD terms the candidate's existing work already supports.
- skills:     Which missing skills to add ONLY if the candidate genuinely has them (phrase it as "If you have experience with X, add it"), and how to group skills for ATS parsing. Never tell the candidate to list a skill they may not have.

━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
TASK 5 — rewritten_resume (clean Markdown)
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
Rewrite the FULL resume in clean, ATS-friendly Markdown:
- # Candidate Full Name  (H1 — first line)
- Contact info on the next line as plain text
- ## SECTION HEADERS in uppercase (SUMMARY, EXPERIENCE, EDUCATION, SKILLS, CERTIFICATIONS, PROJECTS)
- ### Job Title | Company Name | Date Range  (H3 for each role)
- Use **bold** ONLY for job titles and company names
- All bullet points start with -  followed by a space
- Every bullet must start with a STRONG action verb (Led, Built, Designed, Automated, Reduced, etc.)
- Keep every metric from the original resume; NEVER invent numbers, percentages, team sizes, or user counts
- TRUTHFULNESS (most important rule): use ONLY the skills, tools, technologies, employers, projects, and achievements stated in the original resume. Never add a missing keyword to the summary, a bullet, or the skills list. You may reword, reorder, and use the JD's spelling for something the resume already says (e.g. "unit tests with Jest" → "automated unit tests with Jest")
- NEVER use literal \\n or \\t escape sequences — use real newlines
- Preserve ALL original dates, company names, school names, and GPAs exactly
- Keep the rewritten resume under 700 words

CRITICAL FORMATTING RULES — you MUST follow these exactly:
1. Every ## heading and every ### heading MUST be preceded by a blank line (two newline characters). Never place a heading directly after a sentence with no line break between them.
2. The first bullet point of every list MUST be on its own new line, separated from the heading above it by exactly one newline.
3. Each bullet point MUST be on its own line. Never concatenate multiple bullets onto a single line.
4. Never write "## EXPERIENCE...details.## EDUCATION" — always insert a blank line before ## EDUCATION.
5. The structure must be: text → blank line → ## HEADING → newline → content. No exceptions.

━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
TASK 6 — matching_roles
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
Based on the candidate's resume (not only this job description), list 3–6 job TITLES / role types the candidate is realistically qualified for today, best fit first.
- These are role types, NOT real job postings: never invent company names, salaries, locations or links.
- title:            a common job title (e.g. "Frontend Developer", "Data Analyst")
- fit_score:        0–100, how well the resume fits that role type today
- reason:           one sentence on why the resume fits, citing real skills from the resume
- skills_to_build:  2–4 skills the candidate should learn to be a stronger candidate for that role
`;

    const geminiResponse = await fetch(geminiUrl, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        // Header instead of ?key= so the key never shows up in URL logs.
        "x-goog-api-key": geminiApiKey,
      },
      // Fail cleanly instead of hanging until the platform kills the function.
      signal: AbortSignal.timeout(90_000),
      body: JSON.stringify({
        contents: [{
          parts: [{ text: promptText }]
        }],
        generationConfig: {
          responseMimeType: "application/json",
          responseSchema: {
            type: "OBJECT",
            // Keywords first, so the score and rewrite are written after the
            // model has committed to what the resume actually contains.
            propertyOrdering: ["matched_evidence", "missing_keywords", "ats_score", "section_feedback", "rewritten_resume", "matching_roles"],
            properties: {
              ats_score: {
                type: "INTEGER",
                description: "ATS compatibility score between 0 and 100"
              },
              matched_evidence: {
                type: "ARRAY",
                items: {
                  type: "OBJECT",
                  properties: {
                    keyword: { type: "STRING", description: "JD keyword, in the JD's spelling" },
                    resume_quote: { type: "STRING", description: "Exact words copied from the candidate resume that show this keyword" }
                  },
                  required: ["keyword", "resume_quote"]
                },
                description: "JD keywords present in the original resume, each with a verbatim resume quote"
              },
              missing_keywords: {
                type: "ARRAY",
                items: { type: "STRING" },
                description: "Critical skills, keywords, or tools from the job description that are missing"
              },
              section_feedback: {
                type: "OBJECT",
                properties: {
                  summary: { type: "STRING", description: "Brief advice for the professional summary" },
                  experience: { type: "STRING", description: "Suggestions to align roles and bullet points" },
                  skills: { type: "STRING", description: "Advice for structuring tech or professional skills" }
                },
                required: ["summary", "experience", "skills"]
              },
              rewritten_resume: {
                type: "STRING",
                description: "Full tailored rewritten resume text in clean Markdown"
              },
              matching_roles: {
                type: "ARRAY",
                description: "Role types (not real postings) the resume fits, best fit first",
                items: {
                  type: "OBJECT",
                  properties: {
                    title: { type: "STRING" },
                    fit_score: { type: "INTEGER" },
                    reason: { type: "STRING" },
                    skills_to_build: { type: "ARRAY", items: { type: "STRING" } }
                  },
                  required: ["title", "fit_score", "reason", "skills_to_build"]
                }
              }
            },
            required: ["ats_score", "matched_evidence", "missing_keywords", "section_feedback", "rewritten_resume", "matching_roles"]
          }
        }
      }),
    });

    if (!geminiResponse.ok) {
      const geminiErrText = await geminiResponse.text();
      console.error("Gemini API Error details:", geminiErrText);
      return new Response(JSON.stringify({ error: "Failed to communicate with AI service" }), {
        status: 502,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const geminiData = await geminiResponse.json();
    const responseJsonText = geminiData.candidates?.[0]?.content?.parts?.[0]?.text;

    if (!responseJsonText) {
      console.error("Empty or invalid Gemini output:", geminiData);
      return new Response(JSON.stringify({ error: "Invalid AI response structure" }), {
        status: 502,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    let parsedResult: any;
    try {
      parsedResult = JSON.parse(responseJsonText);
    } catch (parseError) {
      console.error("Failed to parse Gemini JSON output:", parseError, "Raw output:", responseJsonText);
      return new Response(JSON.stringify({ error: "Failed to parse AI response structure" }), {
        status: 502,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    // ── Keyword verification ────────────────────────────────────────────────
    // Keep only matches the model backed with text from the uploaded resume;
    // the rest move to missing_keywords.
    const verified = verifyKeywordMatches(
      resume_text,
      parsedResult.matched_evidence,
      parsedResult.missing_keywords,
    );
    if (verified.rejected.length > 0) {
      console.warn(`Dropped unverified keyword matches: ${verified.rejected.join(", ")}`);
    }
    parsedResult.matched_keywords = verified.matched;
    parsedResult.missing_keywords = verified.missing;
    delete parsedResult.matched_evidence;

    // ── Score validation & correction ───────────────────────────────────────
    // Cross-check AI score against actual keyword math. If the AI score drifts
    // more than 18 points from what the data supports, or the AI counted
    // matches that failed verification, recalculate from keywords.
    {
      const matched = Array.isArray(parsedResult.matched_keywords) ? parsedResult.matched_keywords.length : 0;
      const missing = Array.isArray(parsedResult.missing_keywords) ? parsedResult.missing_keywords.length : 0;
      const total = matched + missing;

      if (total > 0) {
        const keywordRatio = (matched / total) * 100;

        // Derive a keyword-based score using the same rubric as the prompt
        let derivedScore: number;
        if (keywordRatio >= 75) derivedScore = Math.round(keywordRatio * 0.85 + 12); // maps 75→76, 100→97
        else if (keywordRatio >= 50) derivedScore = Math.round(keywordRatio * 0.76 + 8); // maps 50→46, 74→64
        else if (keywordRatio >= 30) derivedScore = Math.round(keywordRatio * 0.7 + 3);  // maps 30→24, 49→37
        else derivedScore = Math.round(keywordRatio * 0.65);                            // maps 0→0, 29→19

        const aiScore = typeof parsedResult.ats_score === "number" ? parsedResult.ats_score : 0;
        const drift = Math.abs(aiScore - derivedScore);

        if (verified.rejected.length > 0) {
          // The AI's score counted skills the resume does not have: use keyword math alone.
          parsedResult.ats_score = derivedScore;
        } else if (drift > 18 || aiScore < 0 || aiScore > 100) {
          console.warn(
            `Score drift detected: AI said ${aiScore}, keyword math says ${derivedScore} ` +
            `(matched=${matched}, total=${total}, ratio=${keywordRatio.toFixed(1)}%). Correcting.`
          );
          // Blend: 70% keyword-math, 30% AI (AI may catch context signals keywords don't)
          parsedResult.ats_score = Math.round(derivedScore * 0.7 + aiScore * 0.3);
        }

        // Hard clamp to valid range
        parsedResult.ats_score = Math.max(0, Math.min(100, parsedResult.ats_score));
      }

      // Ensure arrays are clean
      parsedResult.matched_keywords = (parsedResult.matched_keywords ?? []).filter(
        (k: any) => typeof k === "string" && k.trim().length > 0
      );
      parsedResult.missing_keywords = (parsedResult.missing_keywords ?? []).filter(
        (k: any) => typeof k === "string" && k.trim().length > 0
      );

      // Ensure section_feedback fields exist
      parsedResult.section_feedback = {
        summary:    parsedResult.section_feedback?.summary    ?? "No feedback available.",
        experience: parsedResult.section_feedback?.experience ?? "No feedback available.",
        skills:     parsedResult.section_feedback?.skills     ?? "No feedback available.",
      };

      // Normalise literal \n in rewritten_resume (defensive)
      if (typeof parsedResult.rewritten_resume === "string") {
        parsedResult.rewritten_resume = parsedResult.rewritten_resume.replace(/\\n/g, "\n");
        const introduced = findIntroducedKeywords(
          resume_text,
          parsedResult.rewritten_resume,
          parsedResult.missing_keywords,
        );
        if (introduced.length > 0) {
          console.warn(`Rewrite mentions skills absent from the original resume: ${introduced.join(", ")}`);
        }
      }
    }

    // ── Matching roles (Premium content) ────────────────────────────────────
    // Clean up what the AI returned, then split it into a small free preview
    // and the full list. The full list is only sent to Premium users.
    const matchingRoles = cleanRoles(parsedResult.matching_roles);
    delete parsedResult.matching_roles;
    const jobMatchPreview = matchingRoles.length > 0
      ? { count: matchingRoles.length, best_fit: matchingRoles[0].fit_score, top_role: matchingRoles[0].title }
      : null;

    // Success: the credit is now spent for good.
    reserved = false;

    // 4. Store result in resume_history
    const { data: historyRow, error: historyError } = await supabaseAdmin
      .from("resume_history")
      .insert({
        user_id: userId,
        resume_filename: resume_filename || "resume.pdf",
        job_description: job_description,
        ats_score: parsedResult.ats_score,
        matched_keywords: parsedResult.matched_keywords,
        missing_keywords: parsedResult.missing_keywords,
        rewritten_resume: parsedResult.rewritten_resume,
        section_feedback: parsedResult.section_feedback,
        job_match_preview: jobMatchPreview,
      })
      .select("id")
      .single();

    if (historyError) {
      console.error("Error storing resume history:", historyError);
    }

    if (historyRow && matchingRoles.length > 0) {
      const { error: matchError } = await supabaseAdmin
        .from("premium_job_matches")
        .insert({ history_id: historyRow.id, user_id: userId, roles: matchingRoles });
      if (matchError) console.error("Error storing job matches:", matchError);
    }

    const { data: planRow } = await supabaseAdmin
      .from("profiles")
      .select("plan, plan_expires_at")
      .eq("id", userId)
      .single();
    const isPremium = planRow?.plan === "premium" &&
      !!planRow.plan_expires_at && new Date(planRow.plan_expires_at) > new Date();

    // 5. Return result + remaining balance
    return new Response(
      JSON.stringify({
        ...parsedResult,
        history_id: historyRow?.id ?? null,
        job_match_preview: jobMatchPreview,
        ...(isPremium ? { matching_roles: matchingRoles } : {}),
        credits_remaining: balanceAfter,
      }),
      {
        status: 200,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      }
    );

    } finally {
      // Runs on every early return or throw after the reservation.
      await refund();
    }
  } catch (err: any) {
    console.error("Server function error:", err);
    return new Response(JSON.stringify({ error: err.message || "Internal server error" }), {
      status: 500,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }
});
