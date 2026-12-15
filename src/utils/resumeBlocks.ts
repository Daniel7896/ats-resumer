/**
 * Turns the tailored resume Markdown into a simple list of blocks
 * (headings, paragraphs, bullets) with bold/italic runs.
 * The Word and PDF exporters both build their files from this, so the
 * downloaded file always matches the on-screen preview.
 * Kept free of React/DOM imports so Node can run the tests directly.
 */
import { normalizeResume } from "./resumeMarkdown.ts";

export interface TextRun {
  text: string;
  bold?: boolean;
  italic?: boolean;
}

export type BlockType = "h1" | "h2" | "h3" | "p" | "li";

export interface ResumeBlock {
  type: BlockType;
  runs: TextRun[];
}

/** Split one line of Markdown into runs, handling **bold** and *italic*. */
export function parseInline(line: string): TextRun[] {
  const runs: TextRun[] = [];
  const re = /\*\*(.+?)\*\*|\*(.+?)\*/g;
  let last = 0;
  let m: RegExpExecArray | null;
  while ((m = re.exec(line)) !== null) {
    if (m.index > last) runs.push({ text: line.slice(last, m.index) });
    if (m[1] !== undefined) runs.push({ text: m[1], bold: true });
    else runs.push({ text: m[2], italic: true });
    last = m.index + m[0].length;
  }
  if (last < line.length) runs.push({ text: line.slice(last) });
  return runs.filter((r) => r.text.length > 0);
}

export function toBlocks(raw: string): ResumeBlock[] {
  const blocks: ResumeBlock[] = [];
  for (const rawLine of normalizeResume(raw).split("\n")) {
    const line = rawLine.trim();
    if (!line) continue;
    let m: RegExpMatchArray | null;
    if ((m = line.match(/^(#{1,3})\s+(.+)$/))) {
      const type = (["h1", "h2", "h3"] as const)[m[1].length - 1];
      // Headings are already styled, so drop stray ** markers inside them.
      blocks.push({ type, runs: [{ text: m[2].replace(/\*+/g, "").trim() }] });
    } else if ((m = line.match(/^[-•]\s+(.+)$/))) {
      blocks.push({ type: "li", runs: parseInline(m[1]) });
    } else {
      blocks.push({ type: "p", runs: parseInline(line) });
    }
  }
  return blocks;
}

/** Make a filename safe for Windows, macOS and Linux. */
export function safeFileName(name: string): string {
  const cleaned = name.replace(/[\\/:*?"<>|\u0000-\u001f]+/g, "_").replace(/\s+/g, "_").slice(0, 80);
  return cleaned || "resume";
}
