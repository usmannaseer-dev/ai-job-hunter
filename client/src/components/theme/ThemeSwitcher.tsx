"use client";

import { Moon, Palette, Sun } from "lucide-react";
import { useEffect, useState } from "react";
import {
  MODE_STORAGE_KEY,
  THEME_PRESETS,
  THEME_STORAGE_KEY,
  type ColorMode,
  type ThemeId,
} from "@/lib/themes";

export function ThemeSwitcher() {
  const [theme, setTheme] = useState<ThemeId>("ivory-indigo");
  const [mode, setMode] = useState<ColorMode>("day");
  const [open, setOpen] = useState(false);

  useEffect(() => {
    try {
      const savedTheme = (localStorage.getItem(THEME_STORAGE_KEY) as ThemeId) || "ivory-indigo";
      const savedMode = (localStorage.getItem(MODE_STORAGE_KEY) as ColorMode) || "day";
      setTheme(savedTheme);
      setMode(savedMode);
      document.documentElement.dataset.theme = savedTheme;
      document.documentElement.dataset.mode = savedMode;
    } catch {
      // ignore storage errors in restricted contexts
    }
  }, []);

  const applyTheme = (nextTheme: ThemeId) => {
    setTheme(nextTheme);
    document.documentElement.dataset.theme = nextTheme;
    try {
      localStorage.setItem(THEME_STORAGE_KEY, nextTheme);
    } catch {
      // ignore
    }
    setOpen(false);
  };

  const toggleMode = () => {
    const nextMode: ColorMode = mode === "day" ? "dusk" : "day";
    setMode(nextMode);
    document.documentElement.dataset.mode = nextMode;
    try {
      localStorage.setItem(MODE_STORAGE_KEY, nextMode);
    } catch {
      // ignore
    }
  };

  return (
    <div
      aria-label="Theme and color mode controls"
      className="fixed right-4 top-1/2 z-40 -translate-y-1/2 flex flex-col items-center gap-2 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)]/95 p-1.5 shadow-lg backdrop-blur-md"
    >
      <button
        type="button"
        aria-label="Choose color theme"
        aria-expanded={open}
        title="Choose color theme"
        onClick={() => setOpen((v) => !v)}
        className="inline-flex h-10 w-10 items-center justify-center rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-page)] text-[var(--accent)] shadow-xs transition-transform hover:scale-105 cursor-pointer"
      >
        <Palette className="h-4 w-4" />
      </button>

      <button
        type="button"
        aria-label={mode === "day" ? "Switch to soft dusk night mode" : "Switch to light day mode"}
        title={mode === "day" ? "Switch to soft dusk night mode" : "Switch to light day mode"}
        onClick={toggleMode}
        className="inline-flex h-10 w-10 items-center justify-center rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-page)] text-[var(--text-primary)] shadow-xs transition-transform hover:scale-105 cursor-pointer"
      >
        {mode === "day" ? (
          <Moon className="h-4 w-4" />
        ) : (
          <Sun className="h-4 w-4 text-amber-400" />
        )}
      </button>

      {open && (
        <div
          role="menu"
          aria-label="Light-first theme presets"
          className="absolute right-14 top-0 z-50 w-60 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-2 shadow-2xl"
        >
          <p className="px-2.5 py-1 text-[11px] font-semibold uppercase tracking-wider text-[var(--text-muted)]">
            Color Themes
          </p>
          <div className="space-y-0.5">
            {THEME_PRESETS.map((preset) => {
              const active = theme === preset.id;
              return (
                <button
                  key={preset.id}
                  type="button"
                  role="menuitemradio"
                  aria-checked={active}
                  onClick={() => applyTheme(preset.id)}
                  className={`flex w-full items-center justify-between rounded-xl px-2.5 py-1.5 text-left text-xs transition-colors cursor-pointer ${
                    active
                      ? "bg-[var(--accent-soft)] font-semibold text-[var(--accent-ink)]"
                      : "text-[var(--text-primary)] hover:bg-[var(--bg-muted)]"
                  }`}
                >
                  <span>{preset.name}</span>
                  <span className="flex items-center gap-1">
                    <span
                      className="h-3.5 w-3.5 rounded-full border border-black/15"
                      style={{ backgroundColor: preset.swatchBg }}
                    />
                    <span
                      className="h-3.5 w-3.5 rounded-full border border-black/15"
                      style={{ backgroundColor: preset.swatchAccent }}
                    />
                  </span>
                </button>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}
