import dns from "node:dns/promises";
import net from "node:net";
import { z } from "zod";
import { HttpError } from "./HttpError.js";

export const objectIdSchema = z
  .string()
  .trim()
  .regex(/^[0-9a-fA-F]{24}$/, "Invalid resource ID");

export function escapeRegex(input: string): string {
  return input.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

function isPrivateIpv4(ip: string): boolean {
  const parts = ip.split(".").map(Number);
  if (parts.length !== 4 || parts.some((n) => !Number.isInteger(n) || n < 0 || n > 255)) {
    return true;
  }
  const [a, b] = parts;
  if (a === 0 || a === 10 || a === 127) return true;
  if (a === 169 && b === 254) return true; // link-local / cloud metadata
  if (a === 172 && b >= 16 && b <= 31) return true; // RFC1918
  if (a === 192 && b === 168) return true; // RFC1918
  if (a === 100 && b >= 64 && b <= 127) return true; // CGNAT
  if (a >= 224) return true; // multicast / reserved
  return false;
}

function isPrivateIpv6(ip: string): boolean {
  const normalized = ip.toLowerCase();
  if (normalized === "::1" || normalized === "::") return true;
  if (normalized.startsWith("fc") || normalized.startsWith("fd")) return true; // unique local
  if (
    normalized.startsWith("fe8") ||
    normalized.startsWith("fe9") ||
    normalized.startsWith("fea") ||
    normalized.startsWith("feb")
  ) {
    return true; // link-local
  }
  if (normalized.startsWith("::ffff:")) {
    const mappedV4 = normalized.slice("::ffff:".length);
    if (net.isIPv4(mappedV4)) return isPrivateIpv4(mappedV4);
  }
  return false;
}

export function isBlockedIp(ip: string): boolean {
  const version = net.isIP(ip);
  if (version === 4) return isPrivateIpv4(ip);
  if (version === 6) return isPrivateIpv6(ip);
  return true;
}

const BLOCKED_HOSTNAMES = new Set([
  "localhost",
  "localhost.localdomain",
  "metadata.google.internal",
  "metadata",
]);

/**
 * Validates that a user-supplied URL is a safe public HTTPS URL (anti-SSRF).
 */
export function assertSafePublicUrl(rawUrl: string): URL {
  let parsed: URL;
  try {
    parsed = new URL(rawUrl);
  } catch {
    throw new HttpError(400, "Invalid job URL");
  }

  if (parsed.protocol !== "https:") {
    throw new HttpError(400, "Only HTTPS public job URLs are allowed");
  }
  if (parsed.username || parsed.password) {
    throw new HttpError(400, "URLs with embedded credentials are not allowed");
  }

  const host = parsed.hostname.toLowerCase().replace(/^\[|\]$/g, "");
  if (
    !host ||
    BLOCKED_HOSTNAMES.has(host) ||
    host.endsWith(".local") ||
    host.endsWith(".internal") ||
    host.endsWith(".localhost")
  ) {
    throw new HttpError(400, "Private or internal hostnames are not allowed");
  }

  if (net.isIP(host) && isBlockedIp(host)) {
    throw new HttpError(400, "Private or loopback IP addresses are not allowed");
  }

  return parsed;
}

/**
 * Resolves DNS for a hostname and rejects any private/loopback/link-local IP.
 */
export async function assertPublicResolvedHost(hostname: string): Promise<void> {
  const host = hostname.replace(/^\[|\]$/g, "");
  if (net.isIP(host)) {
    if (isBlockedIp(host)) {
      throw new HttpError(400, "Private or loopback IP addresses are not allowed");
    }
    return;
  }

  const records = await dns.lookup(host, { all: true }).catch(() => {
    throw new HttpError(400, "Could not resolve job URL hostname");
  });

  if (records.length === 0 || records.some((r) => isBlockedIp(r.address))) {
    throw new HttpError(400, "Job URL resolves to a disallowed private network address");
  }
}
