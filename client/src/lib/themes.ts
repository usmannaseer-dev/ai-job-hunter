export type ThemeId =
  | "ivory-indigo"
  | "cocoa-cream"
  | "crimson-blush"
  | "royal-lilac"
  | "emerald-mint"
  | "ocean-sky"
  | "sunset-peach"
  | "rosegold-champagne";

export type ColorMode = "day" | "dusk";

export interface ThemePreset {
  id: ThemeId;
  name: string;
  swatchBg: string;
  swatchAccent: string;
}

export const THEME_PRESETS: readonly ThemePreset[] = [
  { id: "ivory-indigo", name: "Ivory & Indigo", swatchBg: "#fafaf9", swatchAccent: "#4f46e5" },
  { id: "cocoa-cream", name: "Cocoa Brown & Cream", swatchBg: "#fbf7f2", swatchAccent: "#7c4a2d" },
  { id: "crimson-blush", name: "Crimson Red & Blush", swatchBg: "#fdf5f6", swatchAccent: "#be123c" },
  { id: "royal-lilac", name: "Royal Purple & Lilac", swatchBg: "#f9f6fe", swatchAccent: "#7c3aed" },
  { id: "emerald-mint", name: "Emerald & Mint", swatchBg: "#f3faf7", swatchAccent: "#059669" },
  { id: "ocean-sky", name: "Ocean Teal & Sky", swatchBg: "#f2f9fb", swatchAccent: "#0284c7" },
  { id: "sunset-peach", name: "Sunset Orange & Peach", swatchBg: "#fff7f2", swatchAccent: "#ea580c" },
  {
    id: "rosegold-champagne",
    name: "Rose Gold & Champagne",
    swatchBg: "#fcf7f4",
    swatchAccent: "#b76e79",
  },
] as const;

export const THEME_STORAGE_KEY = "ajh-theme";
export const MODE_STORAGE_KEY = "ajh-mode";

/**
 * Tiny synchronous script injected in <head> to apply persisted theme & day/dusk mode
 * before first paint (prevents FOUC / theme flash).
 */
export const THEME_INIT_SCRIPT = `(function(){try{var t=localStorage.getItem('${THEME_STORAGE_KEY}')||'ivory-indigo';var m=localStorage.getItem('${MODE_STORAGE_KEY}')||'day';document.documentElement.dataset.theme=t;document.documentElement.dataset.mode=m;}catch(e){}})();`;
