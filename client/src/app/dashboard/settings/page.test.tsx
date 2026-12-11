import { render, screen, waitFor } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import SettingsPage from "./page";

describe("SettingsPage", () => {
  it("loads user profile and resume upload controls", async () => {
    vi.spyOn(globalThis, "fetch").mockResolvedValueOnce({
      ok: true,
      json: async () => ({
        user: {
          id: "u1",
          email: "dev@example.com",
          name: "Senior Dev",
          headline: "Staff Full Stack Engineer",
          yearsExperience: 7,
          skills: ["React", "Next.js", "Node.js"],
          targetRoles: ["Staff Engineer"],
          minSalaryUsd: 150000,
          remoteOnly: true,
          resumeText: "Experienced engineer",
          resumeFileName: "cv.pdf",
          alertEmailEnabled: true,
          alertMinScore: 80,
          createdAt: new Date().toISOString(),
        },
      }),
    } as Response);

    render(<SettingsPage />);
    await waitFor(() => {
      expect(screen.getByDisplayValue("Staff Full Stack Engineer")).toBeInTheDocument();
      expect(screen.getByText(/Uploaded: cv\.pdf/i)).toBeInTheDocument();
    });
  });
});
