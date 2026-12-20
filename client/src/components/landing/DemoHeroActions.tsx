"use client";

import { ArrowRight, Loader2, PlayCircle } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { apiFetch } from "@/lib/api";

const RETRY_DELAYS_MS = [1000, 2000, 4000];

export function DemoHeroActions() {
  const router = useRouter();
  const [backendStatus, setBackendStatus] = useState<"preparing" | "ready" | "unavailable">(
    "preparing"
  );
  const [launchingDemo, setLaunchingDemo] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    let timer: ReturnType<typeof setTimeout> | undefined;

    const probe = async (attempt: number) => {
      try {
        await apiFetch<{ status: string }>("/health");
        if (active) setBackendStatus("ready");
      } catch {
        if (!active) return;
        if (attempt < RETRY_DELAYS_MS.length) {
          timer = setTimeout(() => {
            void probe(attempt + 1);
          }, RETRY_DELAYS_MS[attempt]);
        } else {
          setBackendStatus("unavailable");
        }
      }
    };

    void probe(0);
    return () => {
      active = false;
      if (timer) clearTimeout(timer);
    };
  }, []);

  const handleTryDemo = async () => {
    setLaunchingDemo(true);
    setError(null);
    try {
      await apiFetch("/auth/demo", { method: "POST" });
      router.push("/dashboard");
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Demo workspace is still warming up. Please try again in a moment."
      );
    } finally {
      setLaunchingDemo(false);
    }
  };

  return (
    <div className="space-y-3.5">
      <div className="flex flex-wrap items-center gap-3">
        <Button size="lg" onClick={handleTryDemo} disabled={launchingDemo}>
          {launchingDemo ? (
            <Loader2 className="h-4 w-4 animate-spin" />
          ) : (
            <PlayCircle className="h-4 w-4" />
          )}
          {launchingDemo ? "Preparing your demo..." : "Try Live Demo"}
        </Button>
        <Link
          href="/register"
          className="inline-flex h-12 items-center gap-2 rounded-xl border border-slate-300 bg-white px-6 text-sm font-semibold text-slate-800 shadow-xs transition-colors hover:border-slate-400 hover:bg-slate-50"
        >
          Create Account <ArrowRight className="h-4 w-4" />
        </Link>
      </div>

      <div aria-live="polite" className="min-h-[26px]">
        {backendStatus === "preparing" && (
          <span className="inline-flex items-center gap-2 rounded-full border border-slate-200 bg-white px-3 py-1 text-xs font-medium text-slate-600">
            <span className="h-2 w-2 animate-pulse rounded-full bg-[var(--accent)]" />
            Preparing your demo...
          </span>
        )}
        {backendStatus === "ready" && (
          <Badge variant="success">Live demo ready · One-click workspace</Badge>
        )}
        {backendStatus === "unavailable" && (
          <Badge variant="secondary">Demo preview temporarily unavailable</Badge>
        )}
      </div>
      {error && (
        <p role="alert" className="text-xs font-medium text-rose-600">
          {error}
        </p>
      )}
    </div>
  );
}
