import type { Metadata } from "next";
import { Inter, JetBrains_Mono, Plus_Jakarta_Sans } from "next/font/google";
import { SUPPORTED_BOARD_COUNT } from "@/lib/jobBoards";
import { ThemeSwitcher } from "@/components/theme/ThemeSwitcher";
import { THEME_INIT_SCRIPT } from "@/lib/themes";
import "./globals.css";

const inter = Inter({
  subsets: ["latin"],
  variable: "--font-sans",
  display: "swap",
});

const jakarta = Plus_Jakarta_Sans({
  subsets: ["latin"],
  variable: "--font-display",
  display: "swap",
});

const jetbrainsMono = JetBrains_Mono({
  subsets: ["latin"],
  variable: "--font-mono",
  display: "swap",
});

export const metadata: Metadata = {
  title: {
    default: "AI Job Hunter — Career Intelligence Platform",
    template: "%s | AI Job Hunter",
  },
  description: `Open-source remote job discovery across ${SUPPORTED_BOARD_COUNT} boards, grounded resume tailoring with zero fabricated bullets, ATS gap scoring, and Kanban interview prep.`,
  openGraph: {
    title: "AI Job Hunter — Career Intelligence Platform",
    description: `Discover, score, and track remote Senior Software Engineer roles across ${SUPPORTED_BOARD_COUNT} job boards with grounded CV citations.`,
    type: "website",
  },
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html
      lang="en"
      suppressHydrationWarning
      className={`${inter.variable} ${jakarta.variable} ${jetbrainsMono.variable}`}
    >
      <head>
        <script dangerouslySetInnerHTML={{ __html: THEME_INIT_SCRIPT }} />
      </head>
      <body className="min-h-screen antialiased selection:bg-[var(--accent-soft)] selection:text-[var(--accent-ink)]">
        {children}
        <ThemeSwitcher />
      </body>
    </html>
  );
}
