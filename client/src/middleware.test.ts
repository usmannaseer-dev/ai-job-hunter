import { NextRequest } from "next/server";
import { describe, expect, it } from "vitest";
import { middleware } from "./middleware";

describe("Next.js middleware route protection & security headers (Task 1.7)", () => {
  it("redirects unauthenticated visitors on /dashboard and /admin to /login", () => {
    const dashReq = new NextRequest("http://localhost:3000/dashboard/jobs");
    const dashRes = middleware(dashReq);
    expect(dashRes.status).toBe(307);
    expect(dashRes.headers.get("location")).toBe("http://localhost:3000/login?next=%2Fdashboard%2Fjobs");
    expect(dashRes.headers.get("x-frame-options")).toBe("DENY");
    expect(dashRes.headers.get("x-robots-tag")).toBe("noindex, nofollow");

    const adminReq = new NextRequest("http://localhost:3000/admin");
    const adminRes = middleware(adminReq);
    expect(adminRes.status).toBe(307);
    expect(adminRes.headers.get("location")).toBe("http://localhost:3000/login?next=%2Fadmin");
  });

  it("allows authenticated users onto /dashboard with security headers and noindex", () => {
    const req = new NextRequest("http://localhost:3000/dashboard", {
      headers: { cookie: "token=abc123; csrf_token=xyz789" },
    });
    const res = middleware(req);
    expect(res.status).toBe(200);
    expect(res.headers.get("content-security-policy")).toContain("frame-ancestors 'none'");
    expect(res.headers.get("x-content-type-options")).toBe("nosniff");
    expect(res.headers.get("x-robots-tag")).toBe("noindex, nofollow");
  });

  it("adds security headers without noindex on public routes", () => {
    const req = new NextRequest("http://localhost:3000/");
    const res = middleware(req);
    expect(res.status).toBe(200);
    expect(res.headers.get("x-frame-options")).toBe("DENY");
    expect(res.headers.get("x-robots-tag")).toBeNull();
  });
});
