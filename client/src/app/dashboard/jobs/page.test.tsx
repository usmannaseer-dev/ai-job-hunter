import { render, screen, waitFor } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import JobsPage from "./page";

describe("JobsPage", () => {
  it("renders job listings with remoteRegion badge, URL importer, and Tailor Resume Bullets button", async () => {
    vi.spyOn(globalThis, "fetch").mockResolvedValueOnce({
      ok: true,
      json: async () => ({
        total: 1,
        jobs: [
          {
            id: "j1",
            source: "remotive",
            externalId: "1",
            title: "Senior Next.js Engineer",
            company: "Vercel Partner",
            location: "Worldwide Remote",
            isRemote: true,
            remoteRegion: "Worldwide",
            salaryText: "$140k - $170k",
            tags: ["Next.js", "TypeScript", "Node.js"],
            description: "Build full-stack apps",
            url: "https://example.com/1",
            postedAt: new Date().toISOString(),
            matchScore: 88,
          },
        ],
      }),
    } as Response);

    render(<JobsPage />);
    await waitFor(() => {
      expect(screen.getByText("Senior Next.js Engineer")).toBeInTheDocument();
      expect(screen.getByText("88% Match")).toBeInTheDocument();
      expect(screen.getByRole("button", { name: /Import Job URL/i })).toBeInTheDocument();
      expect(screen.getByRole("button", { name: /Tailor Resume Bullets/i })).toBeInTheDocument();
      expect(screen.getByLabelText(/Filter by remote region/i)).toBeInTheDocument();
    });
  });
});
