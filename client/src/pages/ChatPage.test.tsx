import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { render, screen, waitFor } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { api } from "@/lib/api";
import { ChatPage } from "./ChatPage";

describe("ChatPage", () => {
  it("renders chat list, search grounding toggle, and messages", async () => {
    vi.spyOn(api, "get").mockImplementation(async (url) => {
      if (url === "/chats") {
        return { data: { chats: [{ id: "c1", title: "Market Research", useSearchGrounding: true }] } };
      }
      return {
        data: {
          chat: { id: "c1", title: "Market Research", useSearchGrounding: true },
          messages: [
            {
              id: "m1",
              role: "assistant",
              content: "Gemini response with citations",
              groundingSources: [{ title: "Google News", uri: "https://news.google.com" }],
            },
          ],
        },
      };
    });

    const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
    render(
      <QueryClientProvider client={client}>
        <ChatPage />
      </QueryClientProvider>
    );

    await waitFor(() => {
      expect(screen.getByText("Market Research")).toBeInTheDocument();
      expect(screen.getByText("Gemini response with citations")).toBeInTheDocument();
      expect(screen.getByText("Google News")).toBeInTheDocument();
    });
  });
});
