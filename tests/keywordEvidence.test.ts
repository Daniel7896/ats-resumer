import { test } from "node:test";
import assert from "node:assert/strict";
import {
  findIntroducedKeywords,
  verifyKeywordMatches,
} from "../supabase/functions/_shared/keywordEvidence.ts";

const resume = `Priya Raman
Software Development Intern
- Built 6 ReactJS components for an internal dashboard.
- Wrote Node.js/Express REST endpoints backed by PostgreSQL.
- Added unit tests with Jest.
SKILLS
JavaScript, TypeScript, Git, CI/CD`;

test("keeps matches whose quote is in the resume", () => {
  const r = verifyKeywordMatches(
    resume,
    [
      { keyword: "React", resume_quote: "ReactJS components" },
      { keyword: "automated tests", resume_quote: "unit tests with   Jest" },
    ],
    [],
  );
  assert.deepEqual(r.matched, ["React", "automated tests"]);
  assert.deepEqual(r.rejected, []);
});

test("keeps a match when the keyword itself is in the resume, despite a bad quote", () => {
  const r = verifyKeywordMatches(resume, [{ keyword: "PostgreSQL", resume_quote: "Postgres database" }], []);
  assert.deepEqual(r.matched, ["PostgreSQL"]);
});

test("moves invented matches to missing and reports them", () => {
  const r = verifyKeywordMatches(
    resume,
    [
      { keyword: "Docker", resume_quote: "Deployed containerized services using Docker" },
      { keyword: "Redis", resume_quote: "" },
      { keyword: "Git", resume_quote: "Git" },
    ],
    ["GraphQL"],
  );
  assert.deepEqual(r.matched, ["Git"]);
  assert.deepEqual(r.rejected, ["Docker", "Redis"]);
  assert.deepEqual(r.missing, ["Docker", "Redis", "GraphQL"]);
});

test("whole-word check: 'Java' is not found inside 'JavaScript'", () => {
  const r = verifyKeywordMatches(resume, [{ keyword: "Java", resume_quote: "Java experience" }], []);
  assert.deepEqual(r.rejected, ["Java"]);
});

test("keywords with punctuation match: CI/CD, Node.js", () => {
  const r = verifyKeywordMatches(
    resume,
    [
      { keyword: "CI/CD", resume_quote: "" },
      { keyword: "Node.js", resume_quote: "" },
    ],
    [],
  );
  assert.deepEqual(r.matched, ["CI/CD", "Node.js"]);
});

test("dedupes and never lists a keyword as both matched and missing", () => {
  const r = verifyKeywordMatches(
    resume,
    [
      { keyword: "Git", resume_quote: "Git" },
      { keyword: "git", resume_quote: "Git" },
    ],
    ["GIT", "AWS", "aws"],
  );
  assert.deepEqual(r.matched, ["Git"]);
  assert.deepEqual(r.missing, ["AWS"]);
});

test("tolerates malformed model output", () => {
  const r = verifyKeywordMatches(resume, "not an array", null);
  assert.deepEqual(r, { matched: [], missing: [], rejected: [] });
});

test("flags missing skills that the rewrite added", () => {
  const rewritten = resume + "\n- Deployed containerized services using Docker on AWS.";
  assert.deepEqual(findIntroducedKeywords(resume, rewritten, ["Docker", "AWS", "GraphQL"]), ["Docker", "AWS"]);
});
