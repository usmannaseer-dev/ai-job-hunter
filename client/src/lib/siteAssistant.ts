export interface AssistantReply {
  text: string;
  link?: { label: string; href: string };
}

interface KnowledgeEntry {
  id: string;
  keywords: string[];
  answer: string;
  link?: { label: string; href: string };
}

const KNOWLEDGE_BASE: KnowledgeEntry[] = [
  {
    id: "pricing",
    keywords: ["free", "price", "pricing", "cost", "paid", "credit", "subscription", "stripe", "plan"],
    answer:
      "AI Job Hunter is 100% free ($0/month) with no paywalls or credit cards. Non-AI features (job scanning, deduplication, region filters, PDF skill extraction, Kanban tracking, and market charts) run completely free. For AI scoring and chat, you can plug in your own free Google AI Studio API key under Profile & Settings.",
    link: { label: "Read About the Free Stack", href: "/about" },
  },
  {
    id: "demo",
    keywords: ["demo", "try", "test", "sample", "recruiter", "preview", "login", "account", "signup"],
    answer:
      "You can click 'Try Live Demo' right at the top of the home page to enter a pre-seeded Senior Software Engineer dashboard instantly — no signup form needed. Or create your own free account in 10 seconds to save your resume and track real applications.",
    link: { label: "Create Free Account", href: "/register" },
  },
  {
    id: "boards",
    keywords: ["board", "boards", "source", "sources", "remotive", "remoteok", "arbeitnow", "weworkremotely", "scan", "daily", "duplicate", "dedup", "url", "import", "greenhouse", "lever", "ashby"],
    answer:
      "The daily scanner (06:00 PKT via GitHub Actions) aggregates remote roles from Remotive, RemoteOK, We Work Remotely RSS, and Arbeitnow, merging duplicate listings by company + title into a single card. You can also paste any public Greenhouse, Lever, Ashby, or company career URL into the External Job URL Importer on /dashboard/jobs.",
    link: { label: "Explore Features", href: "/#features" },
  },
  {
    id: "byok",
    keywords: ["api", "key", "byok", "gemini", "google", "limit", "quota", "encrypt", "security", "privacy"],
    answer:
      "AI Job Hunter uses Bring Your Own Key (BYOK) for Google Gemini AI. You can get a free key from Google AI Studio and save it in /dashboard/settings — it is encrypted at rest with AES-256-GCM and only ever used for your own requests. Host API protection (HOST_AI_MODE) ensures the main account is never drained.",
    link: { label: "Go to Profile & Settings", href: "/dashboard/settings" },
  },
  {
    id: "resume",
    keywords: ["resume", "cv", "pdf", "ats", "bullet", "bullets", "rewrite", "tailor", "skills", "extract"],
    answer:
      "Upload any PDF or TXT resume in Profile & Settings — local pdf-parse extracts your text and detects skills (React, Next.js, Node.js, TypeScript, Shopify, AWS, etc.) at zero API cost. On any job card, 'Tailor Resume Bullets' rewrites 3–4 ATS-aligned impact bullets strictly from your real experience without fabricating skills.",
  },
  {
    id: "tracker",
    keywords: ["tracker", "kanban", "track", "application", "interview", "prep", "brief", "stage", "status", "pipeline"],
    answer:
      "The Kanban Application Tracker lets you move roles across Saved → Applied → Screening → Interview → Offer → Rejected. The moment you move a card into Interview, AI Job Hunter automatically generates a structured technical, system-design, and behavioral interview prep brief.",
  },
  {
    id: "region",
    keywords: ["region", "remote", "worldwide", "us", "emea", "apac", "europe", "asia", "timezone", "location", "filter"],
    answer:
      "Every ingested job is automatically normalized into a Remote Region — Worldwide, US, EMEA, or APAC — so you can filter listings on /dashboard/jobs by region, source board, or keyword in one click.",
  },
  {
    id: "stack",
    keywords: ["stack", "tech", "technology", "built", "architecture", "nextjs", "next.js", "express", "mongodb", "atlas", "tailwind", "gsap", "recharts", "github", "self-host", "deploy"],
    answer:
      "AI Job Hunter is an npm workspaces monorepo: Next.js 15 (App Router) + React 19 + Tailwind CSS v4 + Recharts + GSAP on the frontend, and Express 5 TypeScript MVC + Mongoose (MongoDB Atlas M0 with 30-day partial TTL indexes) + Zod on the backend. It is open-source and ready to self-host on Vercel + Render/Vercel Serverless.",
    link: { label: "View GitHub & Architecture", href: "/about" },
  },
  {
    id: "contact",
    keywords: ["contact", "hire", "hiring", "email", "reach", "message", "support", "help", "bug", "feature", "author", "creator"],
    answer:
      "You can reach out directly via our Contact Us page for hiring inquiries, self-hosting help, or feature suggestions — messages are validated and stored directly in our database with zero third-party trackers.",
    link: { label: "Open Contact Us", href: "/contact" },
  },
  {
    id: "what",
    keywords: ["what", "about", "overview", "does", "do", "purpose", "ai job hunter", "platform", "features", "how"],
    answer:
      "AI Job Hunter is a free Career Intelligence Platform built for Senior Software Engineers (React, Next.js, Node.js, TypeScript, MERN, Shopify/WordPress, Cloud/AI). It aggregates 4+ remote job boards daily, scores roles 0–100 against your PDF resume, rewrites ATS bullets honestly, tracks interviews with prep briefs, and visualizes market trends.",
    link: { label: "See How It Works", href: "/#how-it-works" },
  },
];

export const QUICK_QUESTIONS = [
  "Is it really $0/month?",
  "Which job boards are scanned?",
  "How does BYOK API key work?",
  "How do I try the live demo?",
];

export function getSiteAssistantReply(rawInput: string): AssistantReply {
  const query = rawInput.toLowerCase().trim();

  if (!query) {
    return {
      text: "Ask me anything about AI Job Hunter — features, free-tier pricing, job boards, BYOK Gemini keys, resume parsing, or how to try the live demo.",
    };
  }

  if (/^(hi|hello|hey|salam|assalam|good morning|good evening)\b/.test(query)) {
    return {
      text: "Hi there! I'm the AI Job Hunter assistant. Ask me anything about how the platform works, which job boards we scan, how BYOK works, or how to launch the one-click demo.",
    };
  }

  if (/^(thanks|thank you|thx|cool|awesome|great|ok|okay)\b/.test(query)) {
    return {
      text: "Happy to help! Feel free to ask another question anytime, or try the live demo at the top of the page.",
    };
  }

  let bestEntry: KnowledgeEntry | null = null;
  let bestScore = 0;

  for (const entry of KNOWLEDGE_BASE) {
    let score = 0;
    for (const kw of entry.keywords) {
      if (query.includes(kw)) {
        score += kw.length > 5 ? 3 : 2;
      }
    }
    if (score > bestScore) {
      bestScore = score;
      bestEntry = entry;
    }
  }

  if (bestEntry && bestScore > 0) {
    return { text: bestEntry.answer, link: bestEntry.link };
  }

  return {
    text: "I can answer questions about AI Job Hunter's job scanner (Remotive, RemoteOK, WWR, Arbeitnow), $0/month free-tier stack, PDF resume parsing, AI match scoring, BYOK Gemini keys, Kanban interview prep, and self-hosting. Try one of the quick questions or send us a note on the Contact page!",
    link: { label: "Contact Us", href: "/contact" },
  };
}
