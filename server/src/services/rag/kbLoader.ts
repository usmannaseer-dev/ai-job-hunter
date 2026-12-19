import fs from "node:fs/promises";
import path from "node:path";
import { indexKnowledgeBaseGuide, type IndexOptions } from "./indexer.js";

function resolveKbDir(customDir?: string): string {
  if (customDir) return customDir;
  // Works whether cwd is repo root or server/ workspace
  const cwd = process.cwd();
  if (path.basename(cwd).toLowerCase() === "server") {
    return path.resolve(cwd, "..", "content", "kb");
  }
  return path.resolve(cwd, "content", "kb");
}

function extractTitle(markdown: string, fallbackSlug: string): string {
  const match = markdown.match(/^#\s+(.+)$/m);
  return match?.[1]?.trim() || fallbackSlug;
}

export async function loadAndIndexKnowledgeBase(options?: {
  kbDir?: string;
  indexOptions?: IndexOptions;
}): Promise<{ indexedFiles: number; totalChunks: number; slugs: string[] }> {
  const dir = resolveKbDir(options?.kbDir);
  const entries = await fs.readdir(dir);
  const mdFiles = entries.filter((f) => f.toLowerCase().endsWith(".md")).sort();

  let totalChunks = 0;
  const slugs: string[] = [];

  for (const file of mdFiles) {
    const slug = file.replace(/\.md$/i, "");
    const raw = await fs.readFile(path.join(dir, file), "utf8");
    const title = extractTitle(raw, slug);
    const res = await indexKnowledgeBaseGuide({
      slug,
      title,
      markdown: raw,
      options: options?.indexOptions,
    });
    totalChunks += res.chunkCount;
    slugs.push(slug);
  }

  return { indexedFiles: slugs.length, totalChunks, slugs };
}
