import { render, screen, waitFor } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import AiTransparencyPage from "./page";

vi.mock("next/navigation", () => ({
  useRouter: () => ({ push: vi.fn(), replace: vi.fn() }),
  usePathname: () => "/ai-transparency",
}));

describe("AiTransparencyPage", () => {
  it("renders provider status badge, free-first chain, and privacy guarantees", async () => {
    vi.spyOn(globalThis, "fetch").mockResolvedValueOnce({
      ok: true,
      json: async () => ({ status: "ok", db: "connected" }),
    } as Response);

    render(<AiTransparencyPage />);
    expect(screen.getByText(/How AI, RAG, and Your CV Data Work Here/i)).toBeInTheDocument();
    expect(screen.getByText(/Local Rule-Based Engine/i)).toBeInTheDocument();
    expect(screen.getByText(/Explicit CV Consent Gate/i)).toBeInTheDocument();

    await waitFor(() => {
      expect(screen.getByText(/API & Router Online/i)).toBeInTheDocument();
    });
  });
});
