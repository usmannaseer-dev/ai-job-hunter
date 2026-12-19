import { fireEvent, render, screen } from "@testing-library/react";
import { beforeEach, describe, expect, it } from "vitest";
import { ThemeSwitcher } from "./ThemeSwitcher";

describe("ThemeSwitcher (Stage 5 — 8 Light-First Themes + Soft Dusk Mode)", () => {
  const store = new Map<string, string>();

  beforeEach(() => {
    store.clear();
    Object.defineProperty(window, "localStorage", {
      configurable: true,
      value: {
        getItem: (k: string) => store.get(k) ?? null,
        setItem: (k: string, v: string) => store.set(k, v),
        removeItem: (k: string) => store.delete(k),
        clear: () => store.clear(),
      },
    });
    delete document.documentElement.dataset.theme;
    delete document.documentElement.dataset.mode;
  });

  it("switches across the 8 light-first themes and toggles soft dusk mode", () => {
    render(<ThemeSwitcher />);

    fireEvent.click(screen.getByRole("button", { name: /choose color theme/i }));
    expect(screen.getByText("Emerald & Mint")).toBeInTheDocument();
    expect(screen.getByText("Rose Gold & Champagne")).toBeInTheDocument();

    fireEvent.click(screen.getByText("Emerald & Mint"));
    expect(document.documentElement.dataset.theme).toBe("emerald-mint");
    expect(store.get("ajh-theme")).toBe("emerald-mint");

    fireEvent.click(screen.getByRole("button", { name: /switch to soft dusk night mode/i }));
    expect(document.documentElement.dataset.mode).toBe("dusk");
    expect(store.get("ajh-mode")).toBe("dusk");
  });
});
