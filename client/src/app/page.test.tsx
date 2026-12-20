import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import LandingPage from "./page";

vi.mock("next/navigation", () => ({
  useRouter: () => ({ push: vi.fn(), replace: vi.fn() }),
  usePathname: () => "/",
}));

describe("LandingPage", () => {
  it("renders hero, editorial sections, interactive FAQ, and backend wake-up status", async () => {
    vi.spyOn(globalThis, "fetch").mockResolvedValueOnce({
      ok: true,
      json: async () => ({ status: "ok", db: "connected" }),
    } as Response);

    render(<LandingPage />);
    expect(screen.getByText(/AI Job Hunter & Career Intelligence Platform/i)).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /Try Live Demo/i })).toBeInTheDocument();
    expect(screen.getByText(/From resume upload to interview prep in three steps/i)).toBeInTheDocument();
    expect(screen.getByText(/Straight answers before you dive in/i)).toBeInTheDocument();

    // Toggle an FAQ question
    fireEvent.click(screen.getByRole("button", { name: /How does Bring Your Own Key/i }));
    expect(
      screen.getByText(/paste your own free Google AI Studio key in Profile & Settings/i)
    ).toBeInTheDocument();

    await waitFor(() => {
      expect(screen.getByText(/Live demo ready/i)).toBeInTheDocument();
    });
  });
});
