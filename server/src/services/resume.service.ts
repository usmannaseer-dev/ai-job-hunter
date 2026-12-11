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
];

export type PdfTextExtractor = (buffer: Buffer) => Promise<string>;

const defaultPdfExtractor: PdfTextExtractor = async (buffer) => {
  // pdf-parse v1 exports a default function; dynamic import avoids side-effects on load
  const mod = (await import("pdf-parse")) as unknown as {
    default: (buf: Buffer) => Promise<{ text: string }>;
  };
  const parsed = await mod.default(buffer);
  return parsed.text.trim();
};

let activeExtractor: PdfTextExtractor = defaultPdfExtractor;

export function setPdfExtractor(extractor: PdfTextExtractor): void {
  activeExtractor = extractor;
}

export function resetPdfExtractor(): void {
  activeExtractor = defaultPdfExtractor;
}

export function extractSkillsFromText(text: string): string[] {
  const lower = text.toLowerCase();
  return KNOWN_SKILLS.filter((skill) => lower.includes(skill.toLowerCase()));
}

export async function parseResumeBuffer(
  buffer: Buffer,
  mimeType: string
): Promise<{ text: string; extractedSkills: string[] }> {
  const text =
    mimeType === "application/pdf"
      ? await activeExtractor(buffer)
      : buffer.toString("utf8").trim();

  return {
    text,
    extractedSkills: extractSkillsFromText(text),
  };
}
