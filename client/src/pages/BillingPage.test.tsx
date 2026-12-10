import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { render, screen, waitFor } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { api } from "@/lib/api";
import { BillingPage } from "./BillingPage";

describe("BillingPage", () => {
  it("displays plans, available credits, and ledger entries", async () => {
    vi.spyOn(api, "get").mockImplementation(async (url) => {
      if (url === "/billing/plans") {
        return {
          data: {
            plans: [
              { id: "free", name: "Free", priceMonthlyUsd: 0, monthlyCredits: 100, description: "Starter" },
              { id: "starter", name: "Starter", priceMonthlyUsd: 20, monthlyCredits: 2000, description: "Builder" },
              { id: "pro", name: "Pro", priceMonthlyUsd: 100, monthlyCredits: 12000, description: "Scale" },
            ],
          },
        };
      }
      if (url === "/billing/credits") {
        return { data: { balance: 100, plan: "free" } };
      }
      return {
        data: {
          entries: [
            {
              _id: "1",
              delta: 100,
              balanceAfter: 100,
              reason: "signup:free_plan",
              createdAt: new Date().toISOString(),
            },
          ],
        },
      };
    });

    const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
    render(
      <QueryClientProvider client={client}>
        <BillingPage />
      </QueryClientProvider>
    );

    await waitFor(() => {
      expect(screen.getByText(/Billing & Credits/i)).toBeInTheDocument();
      expect(screen.getByText(/signup:free_plan/i)).toBeInTheDocument();
      expect(screen.getByRole("button", { name: /Upgrade to Starter/i })).toBeInTheDocument();
    });
  });
});
