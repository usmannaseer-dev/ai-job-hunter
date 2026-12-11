import { render, screen, waitFor } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import ChatPage from "./page";

describe("ChatPage", () => {
  it("renders Career Coach AI chat history", async () => {
    vi.spyOn(globalThis, "fetch").mockResolvedValueOnce({
      ok: true,
      json: async () => ({
        messages: [
          { id: "m1", role: "assistant", content: "Ready to review your Next.js portfolio." },
        ],
      }),
    } as Response);

    render(<ChatPage />);
    await waitFor(() => {
      expect(screen.getByRole("heading", { level: 1, name: /Career Coach AI/i })).toBeInTheDocument();
      expect(screen.getByText(/Ready to review your Next\.js portfolio/i)).toBeInTheDocument();
    });
  });
});
