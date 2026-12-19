import { render, screen, waitFor } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import AdminPage from "./page";

vi.mock("next/navigation", () => ({
  useRouter: () => ({ replace: vi.fn(), push: vi.fn() }),
}));

vi.mock("@/hooks/useAuth", () => ({
  useAuth: () => ({
    user: {
      id: "admin-1",
      email: "admin@example.com",
      name: "Admin User",
      role: "admin",
      headline: "Admin",
      yearsExperience: 8,
      skills: [],
      targetRoles: [],
      minSalaryUsd: 0,
      remoteOnly: true,
      resumeText: "",
      alertEmailEnabled: false,
      alertMinScore: 75,
      createdAt: new Date().toISOString(),
    },
    isLoading: false,
  }),
}));

vi.mock("@/lib/api", () => ({
  apiFetch: vi.fn(async (path: string) => {
    if (path.startsWith("/admin/ai-metrics")) {
      return {
        totalCalls: 5,
        byProvider: [
          {
            providerId: "local-rule",
            calls: 5,
            errors: 0,
            cached: 0,
            avgLatencyMs: 2,
            totalTokens: 0,
          },
        ],
        byErrorClass: [],
      };
    }
    if (path.startsWith("/admin/ai-providers")) {
      return {
        killSwitchActive: false,
        providers: [
          {
            providerId: "local-rule",
            name: "Local Rule-Based NLP (Zero Keys / Free Forever)",
            docsUrl: "https://github.com/usmannaseer-dev/ai-job-hunter",
            costTier: "free",
            supportsEmbeddings: true,
            defaultFastModel: "rule-based-v1",
            defaultStrongModel: "rule-based-v1",
            enabled: true,
            priority: 60,
            modelOverride: "",
            accountId: "",
            hasStoredKey: false,
            keyMask: null,
            envConfigured: true,
            circuitState: "closed",
            failures: 0,
            lastTestedAt: null,
            lastTestStatus: null,
            lastTestMessage: null,
          },
        ],
      };
    }
    if (path.startsWith("/admin/overview")) {
      return {
        stats: {
          totalUsers: 4,
          adminUsers: 1,
          totalJobs: 120,
          totalApplications: 15,
          hostAiMode: "disabled",
          dailyAiLimit: 10,
        },
        recentAuditLogs: [
          {
            id: "log-1",
            userId: "admin-1",
            action: "auth.login.success",
            ip: "127.0.0.1",
            createdAt: new Date().toISOString(),
          },
        ],
      };
    }
    return {
      users: [
        {
          id: "admin-1",
          email: "admin@example.com",
          name: "Admin User",
          role: "admin",
          hasCustomApiKey: false,
        },
      ],
    };
  }),
}));

describe("AdminPage", () => {
  it("renders admin overview KPIs, user table, and security audit trail", async () => {
    render(<AdminPage />);
    expect(screen.getByText(/Admin Console/i)).toBeInTheDocument();
    await waitFor(() => {
      expect(screen.getByText("120")).toBeInTheDocument();
      expect(screen.getByText("auth.login.success")).toBeInTheDocument();
    });
  });
});
