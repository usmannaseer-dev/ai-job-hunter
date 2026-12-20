import { Radar } from "lucide-react";
import Link from "next/link";

export function SiteFooter() {
  return (
    <footer className="border-t border-slate-200 bg-white">
      <div className="mx-auto grid max-w-6xl gap-10 px-6 py-14 md:grid-cols-4">
        <div className="space-y-3 md:col-span-2">
          <div className="flex items-center gap-2">
            <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-indigo-600 text-white">
              <Radar className="h-4 w-4" />
            </span>
            <span className="text-base font-bold tracking-tight text-slate-900">AI Job Hunter</span>
          </div>
          <p className="max-w-sm text-sm leading-relaxed text-slate-600">
            An open-source, zero-cost workspace built for Senior Software Engineers who want fewer
            tabs, cleaner job signals, and honest resume feedback.
          </p>
        </div>

        <div className="space-y-2.5 text-sm">
          <p className="font-semibold text-slate-900">Product</p>
          <ul className="space-y-2 text-slate-600">
            <li>
              <Link href="/#features" className="hover:text-indigo-600">
                Features
              </Link>
            </li>
            <li>
              <Link href="/#how-it-works" className="hover:text-indigo-600">
                How It Works
              </Link>
            </li>
            <li>
              <Link href="/#faq" className="hover:text-indigo-600">
                FAQ
              </Link>
            </li>
            <li>
              <Link href="/dashboard" className="hover:text-indigo-600">
                Dashboard
              </Link>
            </li>
          </ul>
        </div>

        <div className="space-y-2.5 text-sm">
          <p className="font-semibold text-slate-900">Company</p>
          <ul className="space-y-2 text-slate-600">
            <li>
              <Link href="/about" className="hover:text-indigo-600">
                About
              </Link>
            </li>
            <li>
              <Link href="/open-source" className="hover:text-indigo-600">
                Open Source
              </Link>
            </li>
            <li>
              <Link href="/changelog" className="hover:text-indigo-600">
                Changelog
              </Link>
            </li>
            <li>
              <Link href="/ai-transparency" className="hover:text-indigo-600">
                AI Transparency
              </Link>
            </li>
            <li>
              <Link href="/contact" className="hover:text-indigo-600">
                Contact Us
              </Link>
            </li>
            <li>
              <a
                href="https://github.com/usmannaseer-dev/ai-job-hunter"
                target="_blank"
                rel="noreferrer"
                className="hover:text-indigo-600"
              >
                GitHub Source
              </a>
            </li>
          </ul>
        </div>
      </div>

      <div className="border-t border-slate-200/80 bg-slate-50/70">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-2 px-6 py-5 text-xs text-slate-500">
          <p>© {new Date().getFullYear()} AI Job Hunter. Open source under the MIT License.</p>
          <div className="flex flex-wrap items-center gap-4">
            <Link href="/privacy" className="hover:text-indigo-600">
              Privacy
            </Link>
            <Link href="/terms" className="hover:text-indigo-600">
              Terms
            </Link>
            <Link href="/cookies" className="hover:text-indigo-600">
              Cookies
            </Link>
          </div>
        </div>
      </div>
    </footer>
  );
}
