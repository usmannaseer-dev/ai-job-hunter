import { render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import AboutPage from "./page";

vi.mock("next/navigation", () => ({
  usePathname: () => "/about",
}));

describe("AboutPage", () => {
  it("renders About story and engineering principles", () => {
    render(<AboutPage />);
    expect(
      screen.getByText(/Built to make senior engineering job searches calmer/i)
    ).toBeInTheDocument();
    expect(screen.getByText(/Zero-cost by design/i)).toBeInTheDocument();
  });
});
