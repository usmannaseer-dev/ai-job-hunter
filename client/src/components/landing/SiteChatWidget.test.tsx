import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { SiteChatWidget } from "./SiteChatWidget";

describe("SiteChatWidget", () => {
  it("opens from the floating icon and answers webapp questions", async () => {
    render(<SiteChatWidget />);

    // Initially closed
    expect(screen.queryByRole("dialog", { name: /AI Job Hunter Assistant/i })).not.toBeInTheDocument();

    // Open by clicking floating icon
    fireEvent.click(screen.getByRole("button", { name: /Open AI Job Hunter Assistant/i }));
    expect(screen.getByRole("dialog", { name: /AI Job Hunter Assistant/i })).toBeInTheDocument();

    // Ask a question via input
    const input = screen.getByPlaceholderText(/Ask anything about AI Job Hunter/i);
    fireEvent.change(input, { target: { value: "Which job boards do you scan?" } });
    fireEvent.click(screen.getByRole("button", { name: /Send chat message/i }));

    await waitFor(() => {
      expect(screen.getByText(/Remotive, RemoteOK, We Work Remotely RSS, and Arbeitnow/i)).toBeInTheDocument();
    });

    // Close dialog
    fireEvent.click(screen.getByRole("button", { name: /Close assistant chat/i }));
    expect(screen.queryByRole("dialog", { name: /AI Job Hunter Assistant/i })).not.toBeInTheDocument();
  });
});
