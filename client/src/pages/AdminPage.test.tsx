import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { render, screen, waitFor } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { api } from "@/lib/api";
import { AdminPage } from "./AdminPage";

describe("AdminPage", () => {
  it("renders revenue/cost KPIs, feature usage, and user management rows", async () => {
    vi.spyOn(api, "get").mockImplementation(async (url) => {
      if (url === "/admin/stats") {
        return {
          data: {
            totalUsers: 12,
            mrrUsd: 240,
            totalAiCostUsd: 14.5,
            grossMarginUsd: 225.5,
            usageByFeature: [{ feature: "chat", count: 50, creditsUsed: 100, estimatedCostUsd: 0.1 }],
          },
        };
      }
      if (url === "/admin/users") {
        return {
          data: {
            users: [
              {
                id: "u1",
                name: "Jane Builder",
                email: "jane@example.com",
                role: "user",
                plan: "pro",
                isActive: true,
                creditBalance: 12000,
              },
            ],
          },
        };
      }
      return {
        data: {
          logs: [{ _id: "l1", action: "admin.user.update", createdAt: new Date().toISOString() }],
        },
      };
    });

    const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
    render(
      <QueryClientProvider client={client}>
        <AdminPage />
      </QueryClientProvider>
    );

    await waitFor(() => {
      expect(screen.getByText("$240")).toBeInTheDocument();
      expect(screen.getByText("$225.5")).toBeInTheDocument();
      expect(screen.getByText(/Jane Builder/i)).toBeInTheDocument();
      expect(screen.getByText("admin.user.update")).toBeInTheDocument();
    });
  });
});
