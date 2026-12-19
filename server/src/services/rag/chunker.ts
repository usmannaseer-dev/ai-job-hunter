import { estimateTokens } from "../ai/tokenBudget.js";

export interface TextChunk {
  chunkIndex: number;
  section?: string;
  text: string;
  tokens: number;
}

export interface ChunkOptions {
  targetTokens?: number;
  overlapTokens?: number;
  maxChunks?: number;
  splitOnHeadings?: boolean;
}

const HEADING_RE =
  /^(?:#{1,4}\s+.+|(?:EXPERIENCE|EDUCATION|SKILLS|PROJECTS|SUMMARY|CERTIFICATIONS|WORK HISTORY|TECHNICAL SKILLS)\b[:\s]*)$/i;

/**
 * Splits CV, job description, or knowledge-base text into ~300-500 token chunks
 * with ~50-token overlap, preserving CV headings and bullet boundaries.
 */
export function chunkDocumentText(rawText: string, options: ChunkOptions = {}): TextChunk[] {
  const targetTokens = options.targetTokens ?? 380;
  const overlapTokens = options.overlapTokens ?? 50;
  const maxChunks = options.maxChunks ?? 25;
  const splitOnHeadings = options.splitOnHeadings ?? true;

  const normalized = rawText.replace(/\r\n/g, "\n").trim();
  if (!normalized) return [];

  const targetChars = targetTokens * 4;
  const overlapChars = overlapTokens * 4;

  const lines = normalized.split("\n");
  const segments: Array<{ section?: string; text: string }> = [];
  let currentSection: string | undefined;
  let buffer: string[] = [];

  const flushBuffer = () => {
    const joined = buffer.join("\n").trim();
    if (joined) segments.push({ section: currentSection, text: joined });
    buffer = [];
  };

  for (const line of lines) {
    const trimmed = line.trim();
    if (splitOnHeadings && HEADING_RE.test(trimmed)) {
      flushBuffer();
      currentSection = trimmed.replace(/^#+\s*/, "").slice(0, 80);
      continue;
    }
    if (!trimmed && buffer.length > 0) {
      flushBuffer();
      continue;
    }
    if (trimmed) {
      buffer.push(trimmed);
    }
  }
  flushBuffer();

  const chunks: TextChunk[] = [];
  let activeText = "";
  let activeSection: string | undefined;

  const pushChunk = (text: string, section?: string) => {
    const clean = text.trim();
    if (!clean || chunks.length >= maxChunks) return;
    chunks.push({
      chunkIndex: chunks.length,
      section,
      text: clean.slice(0, 3800),
      tokens: Math.max(1, estimateTokens(clean)),
    });
  };

  for (const seg of segments) {
    if (chunks.length >= maxChunks) break;

    // If a single segment is larger than targetChars, slice it with overlap
    if (seg.text.length > targetChars) {
      if (activeText.trim()) {
        pushChunk(activeText, activeSection);
        activeText = "";
      }
      let start = 0;
      while (start < seg.text.length && chunks.length < maxChunks) {
        const end = Math.min(seg.text.length, start + targetChars);
        pushChunk(seg.text.slice(start, end), seg.section);
        if (end >= seg.text.length) break;
        start = Math.max(start + 1, end - overlapChars);
      }
      activeSection = seg.section;
      continue;
    }

    const sectionChanged = Boolean(activeSection && seg.section && activeSection !== seg.section);
    const wouldOverflow = activeText.length + seg.text.length + 2 > targetChars;

    if (activeText && (sectionChanged || wouldOverflow)) {
      pushChunk(activeText, activeSection);
      const tail = sectionChanged ? "" : activeText.slice(-overlapChars);
      activeText = tail ? `${tail}\n${seg.text}` : seg.text;
      activeSection = seg.section;
    } else {
      activeText = activeText ? `${activeText}\n${seg.text}` : seg.text;
      activeSection = activeSection ?? seg.section;
    }
  }

  if (activeText.trim() && chunks.length < maxChunks) {
    pushChunk(activeText, activeSection);
  }

  return chunks;
}
