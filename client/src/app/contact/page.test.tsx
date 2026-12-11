import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import ContactPage from "./page";

vi.mock("next/navigation", () => ({
  usePathname: () => "/contact",
}));

describe("ContactPage", () => {
  it("validates and submits the contact form", async () => {
    vi.spyOn(globalThis, "fetch").mockResolvedValueOnce({
      ok: true,
      json: async () => ({
        ok: true,
        id: "c1",
        message: "Thanks for reaching out — your note has been received.",
      }),
    } as Response);

    render(<ContactPage />);
    expect(screen.getByText(/Let's start a real conversation/i)).toBeInTheDocument();

    fireEvent.change(screen.getByLabelText(/Your Name/i), { target: { value: "Samira Khan" } });
    fireEvent.change(screen.getByLabelText(/Email Address/i), {
      target: { value: "samira@example.com" },
    });
    fireEvent.change(screen.getByLabelText(/Message/i), {
      target: { value: "We are hiring a Senior Next.js + Node.js engineer for a remote team." },
    });
    fireEvent.click(screen.getByRole("button", { name: /Send Message/i }));

    await waitFor(() => {
      expect(screen.getByText(/Message received/i)).toBeInTheDocument();
    });
  });
});
