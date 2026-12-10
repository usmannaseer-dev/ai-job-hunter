import { render, screen, waitFor } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import App from "./App";
import { api } from "./lib/api";

describe("App", () => {
  it("redirects unauthenticated user to login screen", async () => {
    vi.spyOn(api, "get").mockRejectedValueOnce(new Error("Unauthorized"));
    render(<App />);
    await waitFor(() => {
      expect(screen.getByText(/Sign in to Gemini Platform/i)).toBeInTheDocument();
    });
  });
});
