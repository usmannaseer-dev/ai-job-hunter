"use client";

import { Moon, Palette, Sun } from "lucide-react";
import { useEffect, useState } from "react";
import { Badge } from "@/components/ui/badge";
import {
  type ColorMode,
  MODE_STORAGE_KEY,
  THEME_PRESETS,
  THEME_STORAGE_KEY,
  type ThemeId,
} from "@/lib/themes";

function applyThemeToDocument(theme: ThemeId, mode: ColorMode) {
  if (typeof document === "undefined") return;
  document.documentElement.dataset.theme = theme;
  document.documentElement.dataset.mode = mode;
  try {
    window.localStorage?.setItem(THEME_STORAGE_KEY, theme);
    window.localStorage?.setItem(MODE_STORAGE_KEY, mode);
  } catch {
    // ignore storage errors
  }
}

export function ThemePlayground() {
  const [theme, setTheme] = useState<ThemeId>("ivory-indigo");
  const [mode, setMode] = useState<ColorMode>("day");

  useEffect(() => {
    try {
      const storedTheme = window.localStorage?.getItem(THEME_STORAGE_KEY) as ThemeId | null;
      const storedMode = window.localStorage?.getItem(MODE_STORAGE_KEY) as ColorMode | null;
      if (storedTheme && THEME_PRESETS.some((p) => p.id === storedTheme)) {
        setTheme(storedTheme);
      }
      if (storedMode === "day" || storedMode === "dusk") {
        setMode(storedMode);
      }
    } catch {
      // ignore storage errors
    }
  }, []);

  function pickTheme(next: ThemeId) {
    setTheme(next);
    applyThemeToDocument(next, mode);
  }

  function toggleMode(next: ColorMode) {
    setMode(next);
    applyThemeToDocument(theme, next);
  }

  const active = THEME_PRESETS.find((t) => t.id === theme) ?? THEME_PRESETS[0];

  return (
    <section id="themes" className="border-y border-slate-200 bg-white/80">
      <div className="mx-auto max-w-6xl px-6 py-20" data-gsap="reveal">
        <div className="mx-auto mb-10 max-w-2xl text-center space-y-3">
          <Badge>8 Light-First Themes · Soft Dusk Night Mode</Badge>
          <h2 className="text-3xl font-bold tracking-tight text-slate-900 sm:text-4xl">
            Interactive Theme Playground
          </h2>
          <p className="text-slate-600">
            Designed light-first with zero harsh black screens. Click any palette below to restyle
            the entire app immediately — your choice persists with zero flash on reload.
          </p>
        </div>

        <div className="grid gap-6 lg:grid-cols-12 items-start">
          <div className="lg:col-span-7 grid grid-cols-2 sm:grid-cols-4 gap-3">
            {THEME_PRESETS.map((t) => {
              const selected = t.id === theme;
              return (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => pickTheme(t.id)}
                  aria-pressed={selected}
                  className={`flex flex-col items-start gap-2 rounded-2xl border p-3.5 text-left transition-transform hover:-translate-y-0.5 ${
                    selected
                      ? "border-[var(--accent)] bg-[var(--accent-soft)] ring-2 ring-[var(--accent)]/30"
                      : "border-slate-200 bg-white hover:border-slate-300"
                  }`}
                >
                  <div className="flex items-center gap-1.5">
                    <span
                      className="h-5 w-5 rounded-full border border-black/10"
                      style={{ backgroundColor: t.swatchAccent }}
                    />
                    <span
                      className="h-5 w-5 rounded-full border border-black/10"
                      style={{ backgroundColor: t.swatchBg }}
                    />
                  </div>
                  <p className="text-xs font-bold text-slate-900">{t.name}</p>
                </button>
              );
            })}
          </div>

          <div className="lg:col-span-5 rounded-3xl border border-slate-200 bg-[var(--surface)] p-6 shadow-sm space-y-5">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Palette className="h-4 w-4 text-[var(--accent)]" />
                <span className="text-sm font-bold text-[var(--fg)]">{active.name}</span>
              </div>
              <div className="inline-flex rounded-xl border border-slate-200 bg-white p-1 text-xs font-semibold">
                <button
                  type="button"
                  onClick={() => toggleMode("day")}
                  className={`inline-flex items-center gap-1 rounded-lg px-2.5 py-1 ${
                    mode === "day" ? "bg-[var(--accent)] text-white" : "text-slate-600"
                  }`}
                >
                  <Sun className="h-3.5 w-3.5" />
                  Day
                </button>
                <button
                  type="button"
                  onClick={() => toggleMode("dusk")}
                  className={`inline-flex items-center gap-1 rounded-lg px-2.5 py-1 ${
                    mode === "dusk" ? "bg-[var(--accent)] text-white" : "text-slate-600"
                  }`}
                >
                  <Moon className="h-3.5 w-3.5" />
                  Dusk
                </button>
              </div>
            </div>

            <div className="rounded-2xl border border-[var(--border)] bg-[var(--bg)] p-4 space-y-2">
              <div className="flex items-center justify-between">
                <p className="text-xs font-bold text-[var(--fg)]">
                  Senior Full-Stack Engineer · Remote Worldwide
                </p>
                <span
                  className="rounded-full px-2 py-0.5 text-[11px] font-bold text-white"
                  style={{ backgroundColor: active.swatchAccent }}
                >
                  92% Match
                </span>
              </div>
              <p className="text-xs text-[var(--muted)]">
                Matched: React 19, Next.js 15, TypeScript, Node.js, MongoDB Atlas
              </p>
              <div className="flex flex-wrap gap-1.5 pt-1">
                {["Grounded CV Diff", "0% Fabrication", "Free Forever"].map((tag) => (
                  <span
                    key={tag}
                    className="rounded-md bg-[var(--accent-soft)] px-2 py-0.5 text-[11px] font-medium text-[var(--accent)]"
                  >
                    {tag}
                  </span>
                ))}
              </div>
            </div>

            <p className="text-xs text-[var(--muted)]">
              Soft Dusk mode uses a calm slate-dusk surface (<code>#252a36</code>) instead of harsh
              pure black for comfortable late-evening review.
            </p>
          </div>
        </div>
      </div>
    </section>
  );
}
