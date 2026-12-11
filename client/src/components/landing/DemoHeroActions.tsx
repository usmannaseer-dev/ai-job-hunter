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
    <div className="space-y-3.5">
      <div className="flex flex-wrap items-center gap-3">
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
          className="inline-flex h-12 items-center gap-2 rounded-xl border border-slate-300 bg-white px-6 text-sm font-semibold text-slate-800 shadow-xs transition-colors hover:border-slate-400 hover:bg-slate-50"
        >
          Create Account <ArrowRight className="h-4 w-4" />
        </Link>
      </div>

      <div>
        {backendStatus === "waking" && (
          <Badge variant="warning">Waking free backend container...</Badge>
        )}
        {backendStatus === "ready" && <Badge variant="success">API Online · Ready for Demo</Badge>}
        {backendStatus === "offline" && (
          <Badge variant="secondary">Start API server to try live demo</Badge>
        )}
      </div>
      {error && <p className="text-xs font-medium text-rose-600">{error}</p>}
    </div>
  );
}
