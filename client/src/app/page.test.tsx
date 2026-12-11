import { render, screen, waitFor } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import LandingPage from "./page";

vi.mock("next/navigation", () => ({
  useRouter: () => ({ push: vi.fn(), replace: vi.fn() }),
}));

describe("LandingPage", () => {
  it("renders AI Job Hunter hero, Try Live Demo CTA, and backend wake-up status", async () => {
    vi.spyOn(globalThis, "fetch").mockResolvedValueOnce({
      ok: true,
      json: async () => ({ status: "ok", db: "connected" }),
    } as Response);

    render(<LandingPage />);
    expect(screen.getByText(/AI Job Hunter & Career Intelligence Platform/i)).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /Try Live Demo/i })).toBeInTheDocument();

    await waitFor(() => {
      expect(screen.getByText(/API Online/i)).toBeInTheDocument();
    });
  });
});
