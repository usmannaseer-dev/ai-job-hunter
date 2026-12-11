"use client";

import { ArrowRight, Loader2, PlayCircle } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { apiFetch } from "@/lib/api";

export function DemoHeroActions() {
  const router = useRouter();
  const [backendStatus, setBackendStatus] = useState<"waking" | "ready" | "offline">("waking");
  const [launchingDemo, setLaunchingDemo] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    // Silent background Render free-tier cold-start wake-up ping
    apiFetch<{ status: string }>("/health")
      .then(() => {
        if (active) setBackendStatus("ready");
      })
      .catch(() => {
        if (active) setBackendStatus("offline");
      });
    return () => {
      active = false;
    };
  }, []);

  const handleTryDemo = async () => {
    setLaunchingDemo(true);
    setError(null);
    try {
      await apiFetch("/auth/demo", { method: "POST" });
      router.push("/dashboard");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not launch demo session");
    } finally {
      setLaunchingDemo(false);
    }
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap justify-center gap-3">
        <Button size="lg" onClick={handleTryDemo} disabled={launchingDemo}>
          {launchingDemo ? (
            <Loader2 className="h-4 w-4 animate-spin" />
          ) : (
            <PlayCircle className="h-4 w-4" />
          )}
          {launchingDemo ? "Launching Demo..." : "Try Live Demo"}
        </Button>
        <Link
          href="/register"
          className="inline-flex h-11 items-center gap-2 rounded-lg border border-slate-700 px-6 text-sm font-semibold text-slate-200 hover:bg-slate-800"
        >
          Create Account <ArrowRight className="h-4 w-4" />
        </Link>
      </div>

      <div className="flex justify-center">
        {backendStatus === "waking" && (
          <Badge variant="warning">Waking free backend container...</Badge>
        )}
        {backendStatus === "ready" && <Badge variant="success">API Online · Ready for Demo</Badge>}
        {backendStatus === "offline" && (
          <Badge variant="secondary">Start API server to try live demo</Badge>
        )}
      </div>
      {error && <p className="text-xs text-rose-400">{error}</p>}
    </div>
  );
}
