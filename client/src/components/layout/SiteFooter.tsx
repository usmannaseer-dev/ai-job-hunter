import { Radar } from "lucide-react";
import Link from "next/link";

export function SiteFooter() {
  return (
    <footer className="border-t border-slate-800/80 bg-slate-950">
      <div className="mx-auto grid max-w-6xl gap-10 px-6 py-12 md:grid-cols-4">
        <div className="space-y-3 md:col-span-2">
          <div className="flex items-center gap-2">
            <Radar className="h-5 w-5 text-indigo-400" />
            <span className="text-base font-bold tracking-tight text-slate-100">AI Job Hunter</span>
          </div>
          <p className="max-w-sm text-sm leading-relaxed text-slate-400">
            An open-source, zero-cost workspace built for Senior Software Engineers who want fewer
            tabs, cleaner job signals, and honest resume feedback.
          </p>
        </div>

        <div className="space-y-2.5 text-sm">
          <p className="font-semibold text-slate-200">Product</p>
          <ul className="space-y-2 text-slate-400">
            <li>
              <Link href="/#features" className="hover:text-slate-100">
                Features
              </Link>
            </li>
            <li>
              <Link href="/#how-it-works" className="hover:text-slate-100">
                How It Works
              </Link>
            </li>
            <li>
              <Link href="/#faq" className="hover:text-slate-100">
                FAQ
              </Link>
            </li>
            <li>
              <Link href="/dashboard" className="hover:text-slate-100">
                Dashboard
              </Link>
            </li>
          </ul>
        </div>

        <div className="space-y-2.5 text-sm">
          <p className="font-semibold text-slate-200">Company</p>
          <ul className="space-y-2 text-slate-400">
            <li>
              <Link href="/about" className="hover:text-slate-100">
                About
              </Link>
            </li>
            <li>
              <Link href="/contact" className="hover:text-slate-100">
                Contact Us
              </Link>
            </li>
            <li>
              <a
                href="https://github.com/usmannaseer-dev/ai-job-hunter"
                target="_blank"
                rel="noreferrer"
                className="hover:text-slate-100"
              >
                GitHub Source
              </a>
            </li>
          </ul>
        </div>
      </div>

      <div className="border-t border-slate-800/60">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-2 px-6 py-5 text-xs text-slate-500">
          <p>© {new Date().getFullYear()} AI Job Hunter. Open-source &amp; free-tier first.</p>
          <p>Next.js 15 · Express MVC · MongoDB Atlas M0 · Google Gemini BYOK</p>
        </div>
      </div>
    </footer>
  );
}
