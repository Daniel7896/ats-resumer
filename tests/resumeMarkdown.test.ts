import { test } from "node:test";
import assert from "node:assert/strict";
import { normalizeResume, renderMarkdown, escapeHtml } from "../src/utils/resumeMarkdown.ts";

interface Case {
  name: string;
  input: string;
  mustContain?: string[];
  mustNotContain?: string[];
  mustNotMatch?: RegExp;
}

const cases: Case[] = [
  {
    name: "Known-broken: headings glued to text (the 70% bug case)",
    input: "Strong backend fundamentals.## SUMMARY\nExperienced developer.## EXPERIENCE\n* Built APIs.* Designed systems.",
    mustContain: ["\n## SUMMARY", "\n## EXPERIENCE", "\n- Built APIs"],
    mustNotContain: ["fundamentals.## ", "developer.## ", "* Built"],
  },
  {
    name: "Known-broken: literal \\n escape sequences from Gemini",
    input: "John Doe\\njane@email.com\\n## SKILLS\\n* Python\\n* Django",
    mustContain: ["\n## SKILLS", "\n- Python", "\n- Django"],
    mustNotContain: ["\\n", "* Python", "* Django"],
  },
  {
    name: "Known-good: already correctly formatted (must not double-insert newlines)",
    input: "# Jane Doe\njane@email.com\n\n## EXPERIENCE\n\n### Dev | Corp | 2022\n- Built React app\n- Wrote tests",
    mustContain: ["## EXPERIENCE", "- Built React app", "- Wrote tests"],
    mustNotContain: [],
    // Also check no triple-newlines are introduced
    mustNotMatch: /\n{3,}/,
  },
  {
    name: "Edge case: bold text + heading glued",
    input: "**Skills:** React, Node.## EDUCATION\n* BSc Computer Science",
    mustContain: ["\n## EDUCATION", "\n- BSc"],
    mustNotContain: ["Node.## ", "* BSc"],
  },
  {
    name: "Edge case: multiple bullets on one line separated by periods",
    input: "## EXPERIENCE\n* Led team.* Built APIs.* Reduced latency by 30%.",
    mustContain: ["- Led team", "- Built APIs", "- Reduced latency"],
    mustNotContain: ["* Led", "* Built", "* Reduced"],
  },
  {
    name: "Edge case: heading immediately after heading (no text between)",
    input: "## SUMMARY\nExperienced engineer.## SKILLS\nPython, Django",
    mustContain: ["\n## SKILLS"],
    mustNotContain: ["engineer.## "],
  },
];

for (const c of cases) {
  test(`normalizeResume: ${c.name}`, () => {
    const out = normalizeResume(c.input);
    for (const s of c.mustContain ?? []) assert.ok(out.includes(s), `missing ${JSON.stringify(s)} in ${JSON.stringify(out)}`);
    for (const s of c.mustNotContain ?? []) assert.ok(!out.includes(s), `still has ${JSON.stringify(s)} in ${JSON.stringify(out)}`);
    if (c.mustNotMatch) assert.doesNotMatch(out, c.mustNotMatch);
  });
}

test("renderMarkdown: separate lists stay separate and headings stay outside lists", () => {
  const html = renderMarkdown("## EXPERIENCE\n- Built APIs\n- Led team\n\n## SKILLS\n- Python\n- Django");
  assert.equal((html.match(/<ul /g) ?? []).length, 2);
  assert.doesNotMatch(html, /<ul[^>]*>(?:(?!<\/ul>)[^])*<h2/);
  assert.match(html, /<h2 class="resume-h2">SKILLS<\/h2>/);
  assert.doesNotMatch(html, /<p[^>]*><\/?(ul|li)/);
});

test("renderMarkdown: escapes HTML from the AI output", () => {
  const html = renderMarkdown("# Jane <img src=x onerror=alert(1)>");
  assert.ok(!html.includes("<img"));
  assert.ok(html.includes("&lt;img"));
});

test("renderMarkdown: bold and italic", () => {
  const html = renderMarkdown("**Engineer** at *Acme*");
  assert.match(html, /<strong>Engineer<\/strong>/);
  assert.match(html, /<em>Acme<\/em>/);
});

test("escapeHtml escapes quotes", () => {
  assert.equal(escapeHtml(`a"b'c<d>&`), "a&quot;b&#39;c&lt;d&gt;&amp;");
});
