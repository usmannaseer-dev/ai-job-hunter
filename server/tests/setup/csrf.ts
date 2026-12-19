import type { Response } from "supertest";

/**
 * Extracts the `csrf_token` cookie value from a Supertest response's Set-Cookie header.
 */
export function extractCsrfToken(res: Response): string {
  const cookies = res.headers["set-cookie"];
  const list = Array.isArray(cookies) ? cookies : cookies ? [cookies] : [];
  for (const cookie of list) {
    const match = cookie.match(/(?:^|;\s*)csrf_token=([^;]+)/);
    if (match) return decodeURIComponent(match[1]);
  }
  return "";
}
