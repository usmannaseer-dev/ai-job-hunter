import zlib from "node:zlib";
import { HttpError } from "../utils/HttpError.js";

const KNOWN_SKILLS = [
  "React",
  "Next.js",
  "Node.js",
  "TypeScript",
  "JavaScript",
  "MongoDB",
  "PostgreSQL",
  "GraphQL",
  "Shopify",
  "WordPress",
  "Tailwind CSS",
  "Docker",
  "AWS",
  "GCP",
  "Python",
  "Express",
  "Redis",
  "AI",
  "LLM",
  "Kubernetes",
  "Go",
  "Rust",
];

export type PdfTextExtractor = (buffer: Buffer) => Promise<string>;
export type DocxTextExtractor = (buffer: Buffer) => Promise<string>;

const defaultPdfExtractor: PdfTextExtractor = async (buffer) => {
  const mod = (await import("pdf-parse")) as unknown as {
    default: (buf: Buffer) => Promise<{ text: string }>;
  };
  const parsed = await mod.default(buffer);
  return parsed.text.trim();
};

function decodeXmlEntities(xml: string): string {
  return xml
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&apos;/g, "'");
}

/**
 * Extracts plain text from a .docx ZIP archive's `word/document.xml` using
 * Node.js built-in zlib (zero external dependencies).
 */
export function extractDocxXmlText(buffer: Buffer): string {
  if (buffer.length < 30 || buffer.readUInt32LE(0) !== 0x04034b50) {
    throw new HttpError(400, "Invalid DOCX file format");
  }

  let offset = 0;
  while (offset + 30 <= buffer.length) {
    const sig = buffer.readUInt32LE(offset);
    if (sig !== 0x04034b50) break;

    const compressionMethod = buffer.readUInt16LE(offset + 8);
    const compressedSize = buffer.readUInt32LE(offset + 18);
    const fileNameLen = buffer.readUInt16LE(offset + 26);
    const extraLen = buffer.readUInt16LE(offset + 28);
    const nameStart = offset + 30;
    const dataStart = nameStart + fileNameLen + extraLen;
    const fileName = buffer.toString("utf8", nameStart, nameStart + fileNameLen);

    if (fileName === "word/document.xml") {
      if (compressedSize === 0 || dataStart + compressedSize > buffer.length) {
        throw new HttpError(400, "Unsupported or corrupted DOCX archive");
      }
      const rawSlice = buffer.subarray(dataStart, dataStart + compressedSize);
      const xmlBuf =
        compressionMethod === 0
          ? rawSlice
          : compressionMethod === 8
            ? zlib.inflateRawSync(rawSlice)
            : null;
      if (!xmlBuf) throw new HttpError(400, "Unsupported DOCX compression method");

      const xml = xmlBuf.toString("utf8");
      const text = decodeXmlEntities(
        xml
          .replace(/<\/w:p>/g, "\n")
          .replace(/<w:tab\/>/g, " ")
          .replace(/<[^>]+>/g, "")
      )
        .replace(/[ \t]+/g, " ")
        .replace(/\n{3,}/g, "\n\n")
        .trim();
      return text;
    }

    if (compressedSize === 0) break;
    offset = dataStart + compressedSize;
  }

  throw new HttpError(400, "Could not locate document body inside DOCX file");
}

const defaultDocxExtractor: DocxTextExtractor = async (buffer) => extractDocxXmlText(buffer);

let activeExtractor: PdfTextExtractor = defaultPdfExtractor;
let activeDocxExtractor: DocxTextExtractor = defaultDocxExtractor;

export function setPdfExtractor(extractor: PdfTextExtractor): void {
  activeExtractor = extractor;
}

export function resetPdfExtractor(): void {
  activeExtractor = defaultPdfExtractor;
}

export function setDocxExtractor(extractor: DocxTextExtractor): void {
  activeDocxExtractor = extractor;
}

export function resetDocxExtractor(): void {
  activeDocxExtractor = defaultDocxExtractor;
}

export function sanitizeResumeFileName(originalName: string): string {
  return originalName
    .replace(/[^a-zA-Z0-9._-]/g, "_")
    .replace(/_+/g, "_")
    .slice(0, 120);
}

export function extractSkillsFromText(text: string): string[] {
  const lower = text.toLowerCase();
  return KNOWN_SKILLS.filter((skill) => lower.includes(skill.toLowerCase()));
}

const DOCX_MIME = "application/vnd.openxmlformats-officedocument.wordprocessingml.document";

export async function parseResumeBuffer(
  buffer: Buffer,
  mimeType: string,
  fileName = ""
): Promise<{ text: string; extractedSkills: string[] }> {
  const lowerName = fileName.toLowerCase();
  let text: string;

  if (mimeType === "application/pdf" || lowerName.endsWith(".pdf")) {
    text = await activeExtractor(buffer);
  } else if (mimeType === DOCX_MIME || lowerName.endsWith(".docx")) {
    text = await activeDocxExtractor(buffer);
  } else {
    text = buffer.toString("utf8").trim();
  }

  const trimmed = text.slice(0, 30_000);
  return {
    text: trimmed,
    extractedSkills: extractSkillsFromText(trimmed),
  };
}
