import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { render, screen, waitFor } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { api } from "@/lib/api";
import { AgentPage } from "./AgentPage";

describe("AgentPage", () => {
  it("renders tasks and approval controls when awaiting_approval", async () => {
    vi.spyOn(api, "get").mockResolvedValue({
      data: {
        tasks: [
          {
            id: "t1",
            goal: "Submit checkout order",
            targetUrl: "https://example.com",
            status: "awaiting_approval",
            steps: [],
            pendingAction: {
              action: "click",
              selector: "#pay",
              description: "Click Pay Now",
            },
          },
        ],
      },
    });

    const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
    render(
      <QueryClientProvider client={client}>
        <AgentPage />
      </QueryClientProvider>
    );

    await waitFor(() => {
      expect(screen.getByText(/Click Pay Now/i)).toBeInTheDocument();
      expect(screen.getByRole("button", { name: /Approve/i })).toBeInTheDocument();
      expect(screen.getByRole("button", { name: /Reject/i })).toBeInTheDocument();
    });
  });
});
