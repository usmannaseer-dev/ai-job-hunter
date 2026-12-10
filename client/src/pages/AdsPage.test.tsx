import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { render, screen, waitFor } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { api } from "@/lib/api";
import { AdsPage } from "./AdsPage";

describe("AdsPage", () => {
  it("renders connected Google Ads accounts and weekly report metrics", async () => {
    vi.spyOn(api, "get").mockResolvedValue({
      data: {
        accounts: [
          {
            id: "a1",
            customerId: "123-456-7890",
            accountName: "Acme Ads",
            status: "connected",
            lastReport: {
              impressions: 9500,
              clicks: 310,
              conversions: 19,
              spendUsd: 145,
              ctr: 3.26,
            },
          },
        ],
      },
    });

    const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
    render(
      <QueryClientProvider client={client}>
        <AdsPage />
      </QueryClientProvider>
    );

    await waitFor(() => {
      expect(screen.getByText("Acme Ads")).toBeInTheDocument();
      expect(screen.getByText("9500")).toBeInTheDocument();
      expect(screen.getByText(/Generate Ad Copy/i)).toBeInTheDocument();
    });
  });
});
