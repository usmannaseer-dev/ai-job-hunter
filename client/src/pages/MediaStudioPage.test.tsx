import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { api } from "@/lib/api";
import { MediaStudioPage } from "./MediaStudioPage";

describe("MediaStudioPage", () => {
  it("renders media tabs and existing media jobs", async () => {
    vi.spyOn(api, "get").mockResolvedValue({
      data: {
        jobs: [
          {
            id: "j1",
            type: "image",
            prompt: "Sunset mountain lake",
            status: "completed",
            model: "imagen-model",
            outputUrl: "https://cdn.local/lake.png",
            costCredits: 15,
            createdAt: new Date().toISOString(),
          },
        ],
      },
    });

    const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
    render(
      <QueryClientProvider client={client}>
        <MediaStudioPage />
      </QueryClientProvider>
    );

    await waitFor(() => {
      expect(screen.getByText("Sunset mountain lake")).toBeInTheDocument();
      expect(screen.getByText("completed")).toBeInTheDocument();
    });

    fireEvent.click(screen.getByRole("button", { name: /Video \(Veo\)/i }));
    expect(screen.getByRole("button", { name: /Generate Video \(Veo\)/i })).toBeInTheDocument();
  });
});
