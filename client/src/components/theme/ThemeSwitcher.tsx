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
    <div className="relative flex items-center gap-1.5">
      <button
        type="button"
        aria-label="Choose color theme"
        aria-expanded={open}
        onClick={() => setOpen((v) => !v)}
        className="inline-flex h-9 items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-2.5 text-xs font-medium text-slate-700 shadow-xs transition-colors hover:bg-slate-50"
      >
        <Palette className="h-3.5 w-3.5 text-indigo-600" />
        <span className="hidden sm:inline">Theme</span>
      </button>

      <button
        type="button"
        aria-label={mode === "day" ? "Switch to soft dusk night mode" : "Switch to light day mode"}
        onClick={toggleMode}
        className="inline-flex h-9 w-9 items-center justify-center rounded-xl border border-slate-200 bg-white text-slate-700 shadow-xs transition-colors hover:bg-slate-50"
      >
        {mode === "day" ? <Moon className="h-3.5 w-3.5" /> : <Sun className="h-3.5 w-3.5 text-amber-500" />}
      </button>

      {open && (
        <div
          role="menu"
          aria-label="Light-first theme presets"
          className="absolute right-0 top-11 z-50 w-60 rounded-2xl border border-slate-200 bg-white p-2 shadow-xl"
        >
          <p className="px-2.5 py-1 text-[11px] font-semibold uppercase tracking-wider text-slate-400">
            8 Light-First Themes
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
                  className={`flex w-full items-center justify-between rounded-xl px-2.5 py-1.5 text-left text-xs transition-colors ${
                    active
                      ? "bg-indigo-50 font-semibold text-indigo-700"
                      : "text-slate-700 hover:bg-slate-50"
                  }`}
                >
                  <span>{preset.name}</span>
                  <span className="flex items-center gap-1">
                    <span
                      className="h-3.5 w-3.5 rounded-full border border-slate-300"
                      style={{ backgroundColor: preset.swatchBg }}
                    />
                    <span
                      className="h-3.5 w-3.5 rounded-full"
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
