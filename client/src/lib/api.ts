export const API_URL = process.env.NEXT_PUBLIC_API_URL || "/api";

const MUTATING_METHODS = new Set(["POST", "PUT", "PATCH", "DELETE"]);

export function readCsrfCookie(): string | null {
  if (typeof document === "undefined") return null;
  const match = document.cookie
    .split(";")
    .map((part) => part.trim())
    .find((part) => part.startsWith("csrf_token="));
  return match ? decodeURIComponent(match.slice("csrf_token=".length)) : null;
}

export async function refreshCsrfToken(): Promise<string | null> {
  try {
    const res = await fetch(`${API_URL}/auth/csrf`, {
      method: "GET",
      credentials: "include",
    });
    if (!res.ok) return null;
    const data = (await res.json()) as { csrfToken?: string };
    return data.csrfToken ?? readCsrfCookie();
  } catch {
    return null;
  }
}

export async function apiFetch<T>(path: string, init: RequestInit = {}): Promise<T> {
  const method = (init.method ?? "GET").toUpperCase();
  const isFormData = typeof FormData !== "undefined" && init.body instanceof FormData;

  const buildHeaders = (csrfOverride?: string | null): Record<string, string> => {
    const csrfToken = csrfOverride ?? (MUTATING_METHODS.has(method) ? readCsrfCookie() : null);
    return {
      ...(isFormData ? {} : { "Content-Type": "application/json" }),
      ...(csrfToken ? { "X-CSRF-Token": csrfToken } : {}),
      ...((init.headers as Record<string, string>) ?? {}),
    };
  };

  let res = await fetch(`${API_URL}${path}`, {
    ...init,
    credentials: "include",
    headers: buildHeaders(),
  });

  if (res.status === 403 && MUTATING_METHODS.has(method)) {
    let errText = "";
    try {
      const cloned = (await res.clone().json()) as { error?: string };
      errText = cloned.error ?? "";
    } catch {
      // ignore
    }
    if (errText.toLowerCase().includes("csrf")) {
      const freshToken = await refreshCsrfToken();
      if (freshToken) {
        res = await fetch(`${API_URL}${path}`, {
          ...init,
          credentials: "include",
          headers: buildHeaders(freshToken),
        });
      }
    }
  }

  if (!res.ok) {
    let message = `Request failed (${res.status})`;
    try {
      const errBody = (await res.json()) as { error?: string };
      if (errBody.error) message = errBody.error;
    } catch {
      // ignore non-JSON error body
    }
    throw new Error(message);
  }

  return (await res.json()) as T;
}
