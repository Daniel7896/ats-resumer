import { test } from "node:test";
import assert from "node:assert/strict";
import { parseInline, toBlocks, safeFileName } from "../src/utils/resumeBlocks.ts";

test("parseInline splits bold and italic runs", () => {
  assert.deepEqual(parseInline("Led **5 engineers** to ship *on time*."), [
    { text: "Led " },
    { text: "5 engineers", bold: true },
    { text: " to ship " },
    { text: "on time", italic: true },
    { text: "." },
  ]);
});

test("parseInline keeps plain text as one run", () => {
  assert.deepEqual(parseInline("Plain line"), [{ text: "Plain line" }]);
});

test("toBlocks maps headings, bullets and paragraphs", () => {
  const blocks = toBlocks("# Jane Doe\njane@example.com\n## Experience\n### Engineer, Acme\n* Built **APIs**\n- Cut costs 20%");
  assert.deepEqual(blocks.map((b) => b.type), ["h1", "p", "h2", "h3", "li", "li"]);
  assert.equal(blocks[0].runs[0].text, "Jane Doe");
  assert.deepEqual(blocks[4].runs, [{ text: "Built " }, { text: "APIs", bold: true }]);
});

test("toBlocks handles Gemini output with glued headings and escaped newlines", () => {
  const blocks = toBlocks("Summary text.## SKILLS\\n* React* Node");
  assert.deepEqual(blocks.map((b) => b.type), ["p", "h2", "li", "li"]);
  assert.equal(blocks[1].runs[0].text, "SKILLS");
});

test("toBlocks strips bold markers inside headings", () => {
  assert.equal(toBlocks("## **Skills**")[0].runs[0].text, "Skills");
});

test("safeFileName removes characters Windows rejects", () => {
  assert.equal(safeFileName('my:resume/v2*"final"'), "my_resume_v2_final_");
  assert.equal(safeFileName(""), "resume");
});

test("italic text followed by a space is not split into a bullet", () => {
  const blocks = toBlocks("Cut latency by *40%* at Acme.\n* Built APIs.* Designed systems.");
  assert.deepEqual(blocks.map((b) => b.type), ["p", "li", "li"]);
  assert.deepEqual(blocks[0].runs, [{ text: "Cut latency by " }, { text: "40%", italic: true }, { text: " at Acme." }]);
});
