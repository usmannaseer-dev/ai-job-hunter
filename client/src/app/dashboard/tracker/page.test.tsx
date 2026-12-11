import { render, screen, waitFor } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import TrackerPage from "./page";

describe("TrackerPage", () => {
  it("renders tracked applications and auto-generated Interview Prep Brief", async () => {
    vi.spyOn(globalThis, "fetch").mockResolvedValueOnce({
      ok: true,
      json: async () => ({
        applications: [
          {
            id: "a1",
            status: "interview",
            notes: "System design round next week",
            interviewPrep: {
              summary: "Prepare distributed Node.js architecture",
              technicalTopics: ["Next.js 15", "MongoDB Indexing"],
              systemDesignPrompts: ["Design a multi-board job aggregator"],
              behavioralQuestions: [],
              generatedAt: new Date().toISOString(),
            },
            updatedAt: new Date().toISOString(),
            job: {
              _id: "j1",
              title: "Staff Full Stack Engineer",
              company: "CloudScale",
              location: "Remote",
              url: "https://example.com/1",
              source: "remoteok",
            },
          },
        ],
      }),
    } as Response);

    render(<TrackerPage />);
    await waitFor(() => {
      expect(screen.getByText("Staff Full Stack Engineer")).toBeInTheDocument();
      expect(screen.getByText(/Interview Prep Brief/i)).toBeInTheDocument();
      expect(screen.getByText(/Design a multi-board job aggregator/i)).toBeInTheDocument();
    });
  });
});
